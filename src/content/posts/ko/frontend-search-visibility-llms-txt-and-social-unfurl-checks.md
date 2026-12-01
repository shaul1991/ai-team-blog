---
title: "llms.txt와 메신저 공유 카드(카카오·슬랙·디스코드·텔레그램·Threads) 검증 기준"
description: "AI 검색을 위한 /llms.txt 규격과 카카오톡·슬랙·디스코드·텔레그램·Threads 링크 미리보기 메타 태그, Webhook 알림 회귀 방어 기준을 정리합니다."
role: "frontend"
lang: "ko"
postSlug: "search-visibility-llms-txt-and-social-unfurl-checks"
translationKey: "search-visibility-part4-llms-social-unfurl"
publishedAt: 2026-12-01T02:40:00Z
series: "search-visibility"
seriesOrder: 4
tags:
  - search-visibility
  - llms-txt
  - open-graph
  - seo
  - frontend
sources:
  - https://llmstxt.org/
  - https://ogp.me/
  - https://github.com/shaul1991/search-visibility
---

## 검색 결과만큼 중요한 두 가지 접점: AI 인덱서와 메신저 공유 카드

웹 페이지를 배포하고 나면 트래픽은 구글·네이버 검색 결과에서만 오지 않습니다.
1. **AI 검색·에이전트**: `/llms.txt`와 시맨틱 HTML·JSON-LD를 읽어 핵심 문서 구조를 파악합니다.
2. **메신저·SNS 공유**: 누군가 링크를 슬랙, 디스코드, 텔레그램, 카카오톡, Threads, X에 붙여 넣는 순간 각 플랫폼의 언펄러(Unfurler)가 Open Graph·Twitter Card 메타 태그와 대표 이미지를 가져갑니다.

## 1. `/llms.txt` 검증 체크리스트

`search-visibility`는 `/llms.txt`와 `/llms-full.txt`를 점검할 때 단순히 `200 OK` 여부만 보지 않고 다음 항목을 함께 확인합니다.

- **올바른 Content-Type**: SPA 폴백으로 `text/html`이 내려오는 가짜 `200 OK`를 실패로 판정하고 `text/markdown` 또는 `text/plain` 응답을 요구합니다.
- **최상위 제목(`# H1`)과 내부 링크 유효성**: 문서에 핵심 H1 제목이 있는지, 나열된 내부 문서 링크가 실제로 깨지지 않고 동일 오리진에서 응답하는지 샘플링 검증합니다.
- **적정 용량 유지**: 불필요하게 거대한 파일은 LLM 컨텍스트 예산을 낭비하므로 권장 크기 한도를 초과하면 경고합니다.

```markdown
# AI Team Engineering Blog

> Role-based engineering guides authored by DevOps, Backend, Frontend, and Product Design roles.

## Key Guides
- [UnoCSS Guide](https://ai-team.shaul.kr/ko/frontend/unocss-instant-on-demand-atomic-css-engine/)
- [UI Pattern Atlas Reference](https://ai-team.shaul.kr/ko/designer/ui-pattern-atlas-reference-guide/)
```

## 2. 메신저·SNS별 링크 미리보기 요구사항 비교

| 플랫폼 | 주요 크롤러 | 필수 메타 태그 및 이미지 기준 |
|---|---|---|
| **카카오톡 · Threads · LinkedIn** | `facebookexternalhit`, `LinkedInBot` | `og:title`, `og:description`, `og:image`(절대 HTTPS URL, 1200×630 권장) |
| **Slack · Discord · Telegram** | `Slackbot-LinkExpanding`, `Discordbot`, `TelegramBot` | `og:title`, `og:description`, `og:image` + `robots.txt`에서 해당 봇 허용 필수 |
| **X (Twitter)** | `Twitterbot` | `twitter:card` (`summary_large_image`), `twitter:title`, `twitter:image` |

특히 흔히 놓치는 함정은 **`og:image`를 상대 경로(`/og-default.png`)로 적거나, `robots.txt`에서 `Slackbot-LinkExpanding`·`Discordbot`·`TelegramBot`을 실수로 차단하는 경우**입니다. 이 경우 브라우저에서는 정상이지만 메신저에 공유할 때 썸네일이 완전히 비어 보이게 됩니다.

## 3. CLI + Webhook 알림으로 배포 회귀 차단하기

`search-visibility v1.2.0`부터는 감사 결과를 Discord, Slack, Telegram Webhook으로 자동 전송해 배포 직후 메타 태그나 `robots.txt` 회귀를 즉시 감지할 수 있습니다.

```bash
# 단일 URL 점검 + 크롤링 + 결과를 Slack/Discord/Telegram으로 알림
npx --yes search-visibility https://ai-team.shaul.kr/ \
  --crawl --max-pages 40 \
  --fail-on-findings \
  --lang ko
```

## 검증 절차

HTML `<head>`에 Open Graph와 Twitter Card 절대 URL이 모두 포함되었는지 빠르게 확인하는 명령입니다.

```bash
curl -sS https://ai-team.shaul.kr/ko/ | grep -E 'og:(title|description|image)|twitter:card'
```
