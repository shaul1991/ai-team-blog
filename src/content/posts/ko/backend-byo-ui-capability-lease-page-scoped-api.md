---
title: "BYO-UI 시대의 백엔드: API 사용권 대여와 특정 페이지 한정 접근 통제"
description: "UI는 사용자가 자유롭게 구성하고 서버는 /my-page 전용 단기 토큰, Path 스코프 쿠키, Fetch Metadata 검증으로 API 사용권만 안전하게 대여하는 아키텍처입니다."
role: "backend"
lang: "ko"
postSlug: "byo-ui-capability-lease-page-scoped-api-gateway"
translationKey: "backend-byo-ui-page-scoped-api"
publishedAt: 2026-11-28T13:30:00Z
series: "byo-ui"
seriesOrder: 4
tags:
  - backend
  - api-gateway
  - byo-ui
  - fetch-metadata
  - security
sources:
  - https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies
  - https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Sec-Fetch-Site
  - https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy
---

## Headless SaaS + BYO-UI: 서버는 "자원 사용권"만 빌려준다

앞선 [Frontend 1편](/ko/frontend/chrome-extension-personalized-work-ui-corporate-api/)과 [2편](/ko/frontend/blank-canvas-sandbox-capability-bridge-internal-tools/)에서는 사용자가 AI와 함께 프론트엔드 화면을 자유롭게 구성하는 흐름을 살펴봤습니다. 이 모델이 실제 제품과 사내 플랫폼으로 작동하려면 백엔드의 역할이 근본적으로 달라져야 합니다.

기존 SaaS는 백엔드와 고정된 UI를 한 덩어리로 묶어 제공했습니다. 반면 **BYO-UI(Bring Your Own UI)** 모델에서 백엔드는 **기간·횟수·권한이 제한된 API 사용권(Capability Lease)**과 **실행이 허용된 특정 페이지 경계(예: `/my-page`)**만 제공하고, UI 구성은 사용자에게 완전히 위임합니다.

## 핵심 질문: `/my-page`에서만 API가 동작하게 막을 수 있는가?

결론부터 말하면, 브라우저의 다른 사이트나 같은 사이트의 다른 페이지(`/other-page`)에서 무단 호출하는 것은 **3중 경계 장치**로 실용적으로 완벽히 차단할 수 있습니다. `Referer` 헤더 하나에만 의존하지 않고 아래 세 가지를 함께 묶습니다.

1. **페이지 전용 단기 토큰 (Page-Scoped Ephemeral Token)**: 서버가 `/my-page`를 렌더링할 때만 짧은 수명(5~10분)의 서명 토큰을 내려줍니다.
2. **`Path=/my-page` 쿠키와 하위 API 경로 격리**: API를 `/my-page/api/*`로 배치하고 `HttpOnly; Secure; SameSite=Strict; Path=/my-page` 쿠키를 발급합니다.
3. **Fetch Metadata + Origin/Referer 검증**: `Sec-Fetch-Site: same-origin`과 `Referrer-Policy: same-origin` 기반 경로 검증을 미들웨어에서 강제합니다.

## 1단계: `/my-page` 렌더링 시 전용 단기 토큰과 Path 쿠키 발급

`/my-page` 진입 시점에만 `path`와 만료 시각(`exp`)이 포함된 HMAC 서명 토큰을 생성하고, `/my-page` 하위로만 전송되는 쿠키를 함께 설정합니다.

```js
import { createHmac } from "node:crypto";

export function issuePageLease({ userId, allowedPath, secret, ttlSec = 300 }) {
  const payload = {
    sub: userId,
    path: allowedPath,
    exp: Math.floor(Date.now() / 1000) + ttlSec,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function setMyPageHeaders(res, sessionId) {
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader(
    "Set-Cookie",
    `mypage_lease=${sessionId}; Path=/my-page; HttpOnly; Secure; SameSite=Strict; Max-Age=300`
  );
}
```

## 2단계: `/my-page/api/*` 게이트웨이 검증 미들웨어

다른 도메인이나 `/other-page`에서 들어오는 요청은 토큰, Fetch Metadata, `Referer` 경로 검증 단계에서 즉시 `403 Forbidden`으로 거부합니다.

```js
import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyMyPageApi(req, secret, expectedOrigin) {
  if (req.headers["sec-fetch-site"] !== "same-origin") {
    throw new Error("cross-origin request blocked");
  }
  const referer = req.headers.referer || "";
  if (!referer.startsWith(`${expectedOrigin}/my-page`)) {
    throw new Error("request must originate from /my-page");
  }

  const token = req.headers["x-page-lease"] || "";
  const [body, sig] = String(token).split(".");
  if (!body || !sig) throw new Error("missing page lease token");

  const expectedSig = createHmac("sha256", secret).update(body).digest("base64url");
  if (sig.length !== expectedSig.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
    throw new Error("invalid page lease signature");
  }

  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  if (payload.path !== "/my-page" || payload.exp < Math.floor(Date.now() / 1000)) {
    throw new Error("expired or wrong page lease");
  }
  return payload;
}
```

## 보안 경계의 현실적 한계와 서버 측 최종 방어선

브라우저 기반 방어선은 **타 사이트 호출, 다른 페이지의 XSS, 잘못된 경로에 붙은 익스텐션**을 효과적으로 차단합니다. 다만 로그인한 사용자 본인이 개발자 도구에서 단기 토큰을 직접 복사해 `curl`로 호출하는 것까지 물리적으로 100% 막는 것은 웹 구조상 불가능합니다.

따라서 BYO-UI 백엔드 아키텍처의 완성은 아래 서버 측 통제와 결합될 때 이루어집니다.

- **최소 권한 스코프(Capability Scope)**: 대여한 토큰에 허용된 엔드포인트와 읽기/쓰기 권한만 부여
- **호출 쿼터와 Rate Limit**: 사용자·대여 단위로 분당 요청 수와 일일 상한을 강제
- **만료(TTL)와 즉시 회수(Revocation)**: 대여 기간 종료나 이상 징후 발생 시 서버에서 즉시 사용권 회수
- **전수 감사 로그**: 누가 어떤 페이지를 통해 어떤 API를 호출했는지 변경 이력과 함께 기록
