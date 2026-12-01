---
title: "AI와 Chrome Extension DOM 조작으로 업무 화면 개인화하고 사내 API 연결하기"
description: "개발자와 비개발자가 AI로 Manifest V3 Chrome Extension을 만들어 업무 사이트를 개인화하고, 사내 자원은 승인된 백엔드 API 경계로 안전하게 연동하는 실전 아키텍처입니다."
role: "frontend"
lang: "ko"
postSlug: "chrome-extension-personalized-work-ui-corporate-api"
translationKey: "chrome-extension-personalized-work-ui"
publishedAt: 2026-11-28T13:10:00Z
series: "byo-ui"
seriesOrder: 2
tags:
  - chrome-extension
  - dom
  - frontend
  - ai-workflow
  - api-governance
sources:
  - https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
  - https://developer.chrome.com/docs/extensions/reference/manifest
  - https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_shadow_DOM
---

## 왜 모든 업무 화면 개선을 백로그에 쌓아둘 필요가 없는가

같은 사내 어드민이나 SaaS 대시보드를 쓰더라도 직군과 개인마다 불편한 지점은 제각각입니다. 운영 담당자는 반복 입력을 줄이는 단축 버튼이 필요하고, PM은 상태 배지를 한눈에 강조해 보고 싶으며, 엔지니어는 로그 링크를 바로 복사하고 싶어 합니다.

과거에는 이런 소소한 편의 기능도 프론트엔드 팀에 요청해 스프린트 우선순위를 기다려야 했습니다. 하지만 이제는 개발자뿐 아니라 비개발자도 AI의 도움으로 **Chrome Extension(Manifest V3)**을 직접 만들어 브라우저 위에서 DOM을 조작할 수 있습니다. 핵심은 **개인화 UI 레이어와 회사 자원(API)의 경계를 명확히 분리하는 것**입니다.

## 아키텍처 원칙: Personal UI Layer + Governed Corporate API

- **개인 영역 (Content Script DOM 조작)**: 불필요한 컬럼 숨기기, 자주 쓰는 폼 템플릿 자동 채우기, 특정 상태값 하이라이트, 단축키 추가처럼 브라우저 화면 안에서 완결되는 편의 기능은 직원이 자유롭게 구성합니다.
- **회사 영역 (승인된 사내 Backend API)**: 사내 DB 조회, 결재 상태 변경, 내부 알림 발송처럼 회사 자원이 필요한 기능은 익스텐션에서 직접 DB나 비공식 엔드포인트에 접근하지 않고, **API 연결 신청을 통해 승인된 사내 API 게이트웨이**로만 호출합니다.

이 구조를 지키면 프론트엔드 팀은 공통 핵심 제품에 집중할 수 있고, 각 직원은 자신에게 맞는 업무 도구를 빠르게 만들면서도 회사의 보안·감사 기준을 그대로 유지할 수 있습니다.

## 1단계: 최소 권한 Manifest V3 구성

업무용 익스텐션은 `<all_urls>` 대신 실제로 조작할 업무 도메인만 명시해 권한 범위를 최소화해야 합니다.

```json
{
  "manifest_version": 3,
  "name": "Ops Quick Helper",
  "version": "1.0.0",
  "permissions": ["storage"],
  "host_permissions": [
    "https://admin.example.internal/*",
    "https://api.example.internal/*"
  ],
  "background": {
    "service_worker": "background.js",
    "type": "module"
  },
  "content_scripts": [
    {
      "matches": ["https://admin.example.internal/orders/*"],
      "js": ["content.js"],
      "run_at": "document_idle"
    }
  ]
}
```

## 2단계: SPA 대응과 Shadow DOM 격리 패턴

대부분의 사내 백오피스는 React나 Vue 기반 SPA이므로 초기 로드 시점에 원하는 DOM 요소가 아직 없을 수 있습니다. `MutationObserver`로 대상 노드가 렌더링되는 순간을 감지하고, 주입할 개인화 UI는 **Shadow DOM**으로 감싸 기존 사이트의 CSS와 충돌하지 않게 격리합니다.

```js
// content.js
function mountQuickPanel(anchor) {
  if (document.getElementById("ops-quick-host")) return;

  const host = document.createElement("div");
  host.id = "ops-quick-host";
  const shadow = host.attachShadow({ mode: "open" });

  shadow.innerHTML = `
    <style>
      .bar { display: flex; gap: 8px; margin: 12px 0; font-family: system-ui, sans-serif; }
      button { padding: 6px 12px; border: 1px solid #0b6b52; background: #0b6b52; color: #fff; border-radius: 6px; cursor: pointer; }
    </style>
    <div class="bar">
      <button type="button" id="fetch-summary">사내 재고 요약 불러오기</button>
      <span id="summary-out" aria-live="polite"></span>
    </div>
  `;

  shadow.getElementById("fetch-summary").addEventListener("click", async () => {
    const orderId = location.pathname.split("/").filter(Boolean).pop();
    const out = shadow.getElementById("summary-out");
    out.textContent = "조회 중...";
    const res = await chrome.runtime.sendMessage({ type: "FETCH_ORDER_SUMMARY", orderId });
    out.textContent = res?.ok ? `가용 재고: ${res.available}건` : `조회 실패: ${res?.error ?? "권한 확인 필요"}`;
  });

  anchor.prepend(host);
}

const observer = new MutationObserver(() => {
  const target = document.querySelector("[data-testid='order-detail-header'], main");
  if (target) mountQuickPanel(target);
});
observer.observe(document.body, { childList: true, subtree: true });
```

## 3단계: 사내 API 연결은 Background Service Worker와 승인 토큰으로

Content Script에 API 키를 하드코딩하면 누구나 개발자 도구에서 키를 추출할 수 있습니다. 회사 자원 호출은 `background.js`로 위임하고, 사내 SSO(OAuth2 PKCE)로 발급받은 단기 사용자 토큰과 승인된 API 게이트웨이 엔드포인트를 사용합니다.

```js
// background.js
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== "FETCH_ORDER_SUMMARY") return;
  if (!sender.url?.startsWith("https://admin.example.internal/")) {
    sendResponse({ ok: false, error: "허용되지 않은 출처" });
    return;
  }

  (async () => {
    const { accessToken } = await chrome.storage.session.get("accessToken");
    if (!accessToken) {
      sendResponse({ ok: false, error: "사내 SSO 로그인 필요" });
      return;
    }
    const res = await fetch(`https://api.example.internal/v1/orders/${encodeURIComponent(message.orderId)}/inventory`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    sendResponse({ ok: true, available: data.available });
  })().catch((err) => sendResponse({ ok: false, error: err.message }));

  return true;
});
```

## 현업 도입 전 반드시 점검할 4가지 가드레일

1. **API 연결 신청과 최소 권한**: 읽기 전용(`GET`)과 상태 변경(`POST/PATCH`) 권한을 분리하고, API 게이트웨이에서 사용자 ID 기준 감사 로그와 Rate Limit을 기록합니다.
2. **장기 비밀키 금지**: 익스텐션 번들에는 어떠한 시크릿 키도 넣지 않고, 만료 시간이 짧은 세션 토큰(`chrome.storage.session`)만 사용합니다.
3. **DOM 변경 내성 확보**: 해시된 CSS 클래스명(`.css-1a2b3c`) 대신 `data-testid`, `aria-label`, 시맨틱 태그를 우선 사용하고, 대상 화면이 바뀌면 AI로 셀렉터만 빠르게 갱신합니다.
4. **개인 사용에서 팀 공유로 승격**: 혼자 쓰는 단계는 로컬 Unpacked 로드로 검증하되, 팀 전체가 쓰기 시작하면 Google Workspace 사내 비공개 Chrome Web Store 배포와 코드 리뷰 체계로 전환합니다.
