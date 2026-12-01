---
title: "진단에서 실행으로: 크롤러 토글과 5개 언어 AI 수정 프롬프트 실시간 동기화 UX"
description: "단순 SEO 점수판을 넘어, 크롤러 On/Off 토글 조작이 5개 언어 AI 수정 프롬프트와 robots.txt 규칙으로 즉시 합성되는 인터랙션 설계와 카드 오버플로우 해결 기록입니다."
role: "designer"
lang: "ko"
postSlug: "search-visibility-crawler-toggles-ai-fix-prompt-ux"
translationKey: "search-visibility-part3-ai-fix-prompt-ux"
publishedAt: 2026-12-01T02:30:00Z
series: "search-visibility"
seriesOrder: 3
tags:
  - search-visibility
  - product-design
  - ux
  - ai-prompt
  - css-grid
sources:
  - https://search-visibility.js.org/
  - https://github.com/shaul1991/search-visibility
---

## 진단 도구의 고질적 병목: "점수는 알겠는데, 이제 뭘 고쳐야 하지?"

기존 SEO·웹 감사 도구는 대부분 **점수(Score)와 경고 목록**을 보여 주는 단계에서 멈춥니다. 하지만 개발자가 실제로 원하는 것은 경고 목록을 하나씩 해석하는 일이 아니라, **내 저장소에 바로 적용할 수 있는 구체적인 수정 지시**입니다.

AI 코딩 에이전트(Claude Code, Cursor, Codex, Antigravity)를 일상적으로 쓰는 환경에서는 감사 도구의 최종 출력이 사람용 표가 아니라 **"복사해서 바로 붙여 넣는 실행형 AI 프롬프트(Ready-to-Paste AI Fix Prompt)"**일 때 전환 비용이 0에 가까워집니다.

## 1. 크롤러 On/Off 토글 ↔ 실시간 프롬프트 동기화 모델

`search-visibility.js.org`에서는 16개 검색·AI·SNS 크롤러의 현재 `robots.txt` 상태를 카드 그리드로 보여 주고, 각 카드에 **즉시 조작 가능한 On/Off 토글**을 배치했습니다.

- 초기 상태는 실제 사이트의 `robots.txt` 판정 결과(`b.allowed`)를 그대로 반영합니다.
- 사용자가 특정 크롤러(예: `Google-Extended`)의 토글을 바꾸면 클라이언트 상태 `botOverrides`에 diff만 기록됩니다.
- 상단의 **AI 수정 프롬프트 박스**는 `botOverrides`를 즉시 읽어 정확한 `User-agent` / `Allow` / `Disallow` 블록과 재검증 CLI 명령(`npx search-visibility ... --fail-on-findings`)을 5개 언어(EN, KO, JA, ES, ZH) 중 현재 선택된 언어로 다시 렌더링합니다.

```js
const desired = Object.prototype.hasOwnProperty.call(botOverrides, b.agent)
  ? botOverrides[b.agent]
  : b.allowed;
const isChanged = desired !== b.allowed;
```

이 패턴 덕분에 사용자는 `robots.txt` 문법을 외우지 않아도 **"허용할 봇만 스위치를 켜고 → 프롬프트 복사 → 에이전트에 붙여넣기"** 3단계로 정책 변경을 끝낼 수 있습니다.

## 2. 실전 레이아웃 함정: 상태 배지 2개가 카드 테두리를 뚫고 나가는 문제

실제 운영 화면에서 `Google-Extended` 카드의 토글을 켰을 때, `Gemini Grounding/Training` 라벨 옆에 `Changed`와 `Allowed` 배지 2개가 동시에 붙으면서 우측 배지가 카드 테두리 밖으로 튀어나가는 버그가 발생했습니다.

### 원인과 해결 패턴

| 항목 | 깨졌던 상태 | 수정 후 |
|---|---|---|
| **그리드 아이템** | `.bot-pill`에 `min-width` 미지정 | `min-width: 0` 추가해 그리드 트랙 폭을 엄격히 준수 |
| **하단 메타 행** | `display: flex` (줄바꿈 없음) | `flex-wrap: wrap; gap: 6px 8px;` 허용 |
| **라벨 & 배지 그룹** | 인라인 스타일, 고정 패딩 | `.bot-label { overflow-wrap: anywhere }`, `.bot-badges { margin-left: auto; flex-wrap: wrap }` |

```css
.bot-pill {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.bot-pill .bot-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
  min-width: 0;
}
.bot-pill .bot-badges {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  margin-left: auto;
  flex-shrink: 0;
}
```

이 수정으로 짧은 라벨(`Google Search`)에서는 한 줄을 유지하고, 긴 라벨(`Gemini Grounding/Training`)에 `Changed` 배지가 추가될 때는 배지 그룹이 카드 내부에서 우측 정렬로 자연스럽게 줄바꿈됩니다.

## 3. 다국어 UX 설계 원칙

5개 언어(EN, KO, JA, ES, ZH)를 지원할 때 가장 흔한 실수는 **영어 길이에 맞춰 고정 폭을 잡는 것**입니다. 독일어·스페인어·영어의 설명 문자열은 한국어보다 1.5~2배 길어질 수 있으므로, 모든 상태 칩과 토글 카드에는 `flex-wrap: wrap`과 `min-width: 0`을 기본 계약으로 두어야 합니다.
