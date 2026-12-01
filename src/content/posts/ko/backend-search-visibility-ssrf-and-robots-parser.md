---
title: "공개 URL 감사 API의 SSRF 방어와 RFC 9309 robots.txt 판정기 설계"
description: "Cloudflare Workers 기반 공개 URL 감사 API에서 사설 IP·메타데이터·대용량 응답을 막는 SSRF 방어와 RFC 9309 최장 일치 robots.txt 평가 로직을 정리합니다."
role: "backend"
lang: "ko"
postSlug: "search-visibility-ssrf-and-robots-parser"
translationKey: "search-visibility-part1-ssrf-robots"
publishedAt: 2026-12-01T02:10:00Z
series: "search-visibility"
seriesOrder: 1
tags:
  - search-visibility
  - ssrf
  - security
  - robots-txt
  - cloudflare-workers
sources:
  - https://github.com/shaul1991/search-visibility
  - https://www.rfc-editor.org/rfc/rfc9309.html
  - https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html
---

## 공개 URL 감사 도구가 마주하는 첫 번째 위협: SSRF와 메모리 고갈

사용자가 입력한 임의의 URL을 서버가 대신 `fetch()`해 HTML·`robots.txt`·`llms.txt`를 점검하는 웹 체크리스트(`search-visibility.js.org`)는 구조적으로 **SSRF(Server-Side Request Forgery)**와 **응답 폭탄(Response Bomb)**에 노출됩니다.

공격자가 `http://169.254.169.254/latest/meta-data/`, `http://[::ffff:127.0.0.1]/`, `http://metadata.google.internal/`, 혹은 리다이렉트 끝에서 내부망으로 우회하는 URL을 넣거나, 수 GB짜리 스트림을 무한 응답하면 워커가 내부 자원에 접근하거나 메모리 한도 초과로 중단될 수 있습니다.

## 1. 다층 SSRF 방어: `validatePublicUrl` + 리다이렉트 홉별 재검증

`search-visibility`의 `web/audit.mjs`는 요청 전과 **모든 리다이렉트 홉(최대 5회)**마다 동일한 검증 함수를 통과하도록 강제합니다.

```js
function isPrivateIpv4(host) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return false;
  const parts = m.slice(1).map(Number);
  if (parts.some((n) => n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;             // Link-local / Cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;    // RFC 1918
  if (a === 192 && b === 168) return true;             // RFC 1918
  if (a === 100 && b >= 64 && b <= 127) return true;   // CGNAT (RFC 6598)
  return a >= 224;                                     // Multicast / Reserved
}

function isPrivateIpv6(rawHost) {
  const host = rawHost.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host.includes(":")) return false;
  if (host === "::" || host === "::1") return true;
  if (host.startsWith("fc") || host.startsWith("fd")) return true; // ULA
  if (/^fe[89ab]/.test(host)) return true;                         // Link-local
  if (host.startsWith("::ffff:") && isPrivateIpv4(host.slice(7))) return true;
  return false;
}
```

여기에 더해 `validatePublicUrl`은 다음 조건을 추가로 차단합니다.
- `http:` / `https:` 외의 모든 스킴(`file:`, `ftp:`, `gopher:` 등) 차단
- `https://user:pass@host/` 형태의 URL 내 자격 증명(`username`, `password`) 차단
- `localhost`, `*.localhost`, `*.local`, `*.internal`, `metadata.google.internal` 및 점(`.`)이 없는 단일 라벨 호스트 차단

## 2. 스트리밍 바이트 상한: `readTextLimited`

`response.text()`를 그대로 호출하면 `Content-Length`를 속이거나 청크 전송으로 수백 MB를 보내는 서버에 무방비로 당합니다. `ReadableStream` 리더로 바이트를 직접 누적하고 상한(HTML 2MB, `robots.txt`/`llms.txt` 512KB)을 넘으면 즉시 `reader.cancel()`로 연결을 끊습니다.

```js
async function readTextLimited(response, maxBytes) {
  if (!response.body) return { text: "", bytes: 0, truncated: false };
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  let truncated = false;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        const keep = value.byteLength - (total - maxBytes);
        if (keep > 0) chunks.push(value.subarray(0, keep));
        total = maxBytes;
        truncated = true;
        await reader.cancel().catch(() => {});
        break;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { text: new TextDecoder().decode(combined), bytes: total, truncated };
}
```

## 3. RFC 9309 `robots.txt` 최장 일치 판정과 크롤러 역할 분리

AI 검색 시대의 `robots.txt`는 단순히 "허용/차단"의 이분법이 아닙니다. **검색 노출용 봇은 열고 학습용 봇은 정책에 따라 선택적으로 제어**하는 구조가 표준이 되고 있습니다.

| 역할 분류 | 대표 User-Agent | 권장 기본 전략 |
|---|---|---|
| **전통 검색** | `Googlebot`, `Yeti`, `Daum`, `Bingbot` | 공개 페이지 허용 (`Allow: /`) |
| **AI 검색·인용** | `OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot` | AI 답변 출처 노출을 원하면 허용 |
| **AI 그라운딩·학습** | `Google-Extended`, `GPTBot`, `ClaudeBot` | 조직의 콘텐츠 학습 정책에 따라 선택 |
| **SNS·메신저 미리보기** | `Slackbot-LinkExpanding`, `Discordbot`, `TelegramBot`, `facebookexternalhit`, `Twitterbot`, `LinkedInBot` | 공유 카드 깨짐 방지를 위해 허용 |

판정 엔진은 **RFC 9309**에 따라 다음 우선순위를 엄격히 지킵니다.
1. 특정 `User-agent` 그룹이 존재하면 `*` 와일드카드 그룹 대신 해당 전용 그룹만 평가합니다.
2. 동일 에이전트 그룹이 파일에 여러 번 등장하면 규칙을 병합합니다.
3. 경로 매칭은 **가장 긴 패턴 일치(Longest Match)**가 우선하며, 길이가 같을 때는 `Allow`가 `Disallow`보다 우선합니다.

## 검증 절차

`search-visibility` 저장소에서 SSRF 차단과 RFC 9309 매칭 테스트를 직접 실행해 검증할 수 있습니다.

```bash
node --test tests/web-audit.test.mjs tests/robots-rfc9309.test.mjs
```
