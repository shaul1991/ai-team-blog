---
title: "창의성을 막지 않는 사내 개인화 툴: 백지 셸과 격리 샌드박스 API 브릿지"
description: "고정된 UI 블록으로 창의성을 묶지 않고, 크롬 익스텐션 파일 공유에서 격리 iframe 샌드박스와 postMessage API 브릿지로 확장하는 사내 툴 아키텍처입니다."
role: "frontend"
lang: "ko"
postSlug: "blank-canvas-sandbox-capability-bridge-internal-tools"
translationKey: "frontend-blank-canvas-sandbox"
publishedAt: 2026-11-28T13:25:00Z
series: "byo-ui"
seriesOrder: 3
tags:
  - frontend
  - sandbox-iframe
  - postmessage
  - internal-tools
  - security
sources:
  - https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe
  - https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage
  - https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP
---

## 1편 이후의 질문: 기존 사이트 DOM을 덧칠하지 않고, 백지 위에서 자유롭게 만들 수는 없을까?

[1편: 크롬 익스텐션 DOM 조작과 사내 API 연결](/ko/frontend/chrome-extension-personalized-work-ui-corporate-api/)에서는 기존 업무 사이트 위에 개인화 UI를 얹는 패턴을 다뤘습니다. 하지만 실무에서 한 걸음 더 들어가면 두 가지 질문이 자연스럽게 따라옵니다.

1. 남의 어드민 화면 DOM을 억지로 파싱하는 대신, **회사가 아예 빈 도화지(Canvas) 페이지를 하나 열어주면** 훨씬 안정적이지 않을까?
2. 내가 만든 화면을 동료에게 공유할 때, **고정된 컴포넌트 블록(JSON)으로 묶어버리면 AI 시대의 무기인 사람의 창의성과 독창성이 제약**되지 않을까?

이 글에서는 **표현의 자유(HTML/CSS/JS/Canvas)는 100% 열어두고, 보안 경계만 API 문(Bridge)에서 통제하는 2단계 전략**을 정리합니다.

## 왜 고정된 UI 블록 대신 "격리 샌드박스"가 필요한가

미리 정의된 `Input`, `Table`, `Card` 같은 선언적 JSON 블록은 안전하지만, 결국 플랫폼 팀이 미리 상상한 레이아웃 안에서만 조합할 수 있습니다. 공간형 보드, 키보드 중심 트리아지 화면, 커스텀 시각화처럼 **생각지 못한 독창적인 업무 도구**를 만들려면 임의의 HTML·CSS·JS를 그대로 실행할 수 있어야 합니다.

그렇다고 남이 만든 `<script>`를 사내 SSO 쿠키가 살아 있는 메인 도메인에 그대로 저장해 실행하면 Stored XSS 사고로 직결됩니다. 해법은 **단계적 도입**입니다.

- **1단계 (지금 당장 시작)**: 개인·소규모 팀은 **Chrome Extension 폴더/ZIP 파일 공유**로 빠르게 실험하고, 사내 자원만 승인된 백엔드 API로 연결합니다.
- **2단계 (URL 공유로 확장할 때)**: 회사가 **사내 SSO 부모 셸** + **완전 격리된 별도 도메인의 `iframe sandbox`**를 제공하고, 사내 API 호출만 `postMessage` 브릿지로 검문합니다.

## 1단계: 부모 셸의 Capability Bridge (사내 SSO 영역)

부모 셸(`https://canvas.example.internal`)은 사내 SSO 로그인 상태를 가지며, 격리된 샌드박스 도메인(`https://sandbox.canvas-usercontent.internal`)에서 올라오는 API 요청만 검증·승인해 대신 호출합니다.

```js
// parent-shell.js (https://canvas.example.internal)
const SANDBOX_ORIGIN = "https://sandbox.canvas-usercontent.internal";
const ALLOWED_ENDPOINTS = new Map([
  ["inventory.get", (p) => `/api/v1/orders/${encodeURIComponent(p.orderId)}/inventory`],
]);

window.addEventListener("message", async (event) => {
  if (event.origin !== SANDBOX_ORIGIN) return;
  const { requestId, action, params } = event.data ?? {};
  const buildPath = ALLOWED_ENDPOINTS.get(action);
  if (!requestId || !buildPath) {
    event.source?.postMessage({ requestId, ok: false, error: "허용되지 않은 API" }, SANDBOX_ORIGIN);
    return;
  }

  try {
    const res = await fetch(buildPath(params ?? {}), { credentials: "same-origin" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    event.source?.postMessage({ requestId, ok: true, data }, SANDBOX_ORIGIN);
  } catch (err) {
    event.source?.postMessage({ requestId, ok: false, error: err.message }, SANDBOX_ORIGIN);
  }
});
```

## 2단계: 제약 없는 샌드박스 `iframe` 마운트

샌드박스 `iframe`에는 `allow-same-origin`을 넣지 않거나 아예 **쿠키가 없는 별도 도메인**을 사용해, 어떤 스크립트가 돌더라도 사내 SSO 세션에 직접 접근할 수 없게 차단합니다.

```html
<iframe
  id="custom-workspace"
  src="https://sandbox.canvas-usercontent.internal/apps/ops-board/"
  sandbox="allow-scripts"
  referrerpolicy="no-referrer"
  title="개인화 업무 워크스페이스"
></iframe>
```

샌드박스 내부의 커스텀 화면은 HTML, CSS, Canvas, WebGL 등 어떤 구조든 자유롭게 그리면서, 회사 데이터만 `postMessage`로 요청합니다.

```js
// sandbox-app.js (격리 도메인 내부)
const PARENT_ORIGIN = "https://canvas.example.internal";

export function callCompanyApi(action, params) {
  return new Promise((resolve, reject) => {
    const requestId = crypto.randomUUID();
    const onReply = (event) => {
      if (event.origin !== PARENT_ORIGIN || event.data?.requestId !== requestId) return;
      window.removeEventListener("message", onReply);
      if (event.data.ok) resolve(event.data.data);
      else reject(new Error(event.data.error));
    };
    window.addEventListener("message", onReply);
    window.parent.postMessage({ requestId, action, params }, PARENT_ORIGIN);
  });
}
```

## 실무 도입 체크리스트

1. **가볍게 시작하기**: 처음부터 플랫폼을 크게 짓지 말고, **크롬 익스텐션 파일 공유**로 실제 수요와 유용한 사내 API 목록부터 검증합니다.
2. **명시적 `event.origin` 검증**: `postMessage` 양쪽 모두 `"*"` 대신 정확한 출처 문자열을 비교합니다.
3. **최초 1회 사용자 권한 동의**: 동료가 공유 링크를 처음 열 때 *"이 툴이 내 권한으로 `inventory.get`을 호출하도록 허용할까요?"* 확인 절차를 두면 의도치 않은 호출을 막을 수 있습니다.
4. **엄격한 CSP 적용**: 샌드박스 도메인에는 `connect-src 'none'`을 걸어 외부 서버로 사내 데이터가 유출되는 경로를 차단합니다.
