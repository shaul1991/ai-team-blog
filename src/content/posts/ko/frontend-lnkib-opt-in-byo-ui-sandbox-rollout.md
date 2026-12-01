---
title: "기존 Link-in-Bio 서비스에 옵트인 BYO-UI 샌드박스를 점진 도입하는 패턴"
description: "기존 템플릿 기반 Link-in-Bio 사용자를 깨뜨리지 않으면서 화이트리스트 계정부터 격리 샌드박스 BYO-UI 모드를 안전하게 여는 점진적 롤아웃 패턴을 정리합니다."
role: "frontend"
lang: "ko"
postSlug: "lnkib-opt-in-byo-ui-sandbox-rollout"
translationKey: "lnkib-part4-opt-in-byo-ui-sandbox"
publishedAt: 2026-12-01T03:20:00Z
series: "lnkib"
seriesOrder: 4
tags:
  - lnkib
  - byo-ui
  - sandbox
  - feature-flag
  - frontend
sources:
  - https://developer.mozilla.org/en-US/docs/Web/HTML/Element/iframe#sandbox
  - https://lnkib.com/
---

## 기존 템플릿 서비스에 '자유 UI(BYO-UI)'를 한 번에 열면 생기는 문제

Link-in-Bio 서비스의 대다수 사용자는 빠르고 실패 없는 **기본 템플릿 모드**를 원합니다. 반면 AI 코딩 도구를 다루는 파워 유저는 정해진 블록을 넘어 **자신만의 레이아웃·인터랙션으로 페이지를 직접 구성(BYO-UI)**하고 싶어합니다.

기존 편집기를 통째로 갈아엎으면 두 가지 위험이 동시에 발생합니다.
- 일반 사용자의 온보딩 복잡도가 급증하고 기존 발행 페이지의 호환성이 흔들립니다.
- 사용자 작성 HTML/JS가 부모 도메인의 세션 쿠키나 인증 컨텍스트에 접근할 경우 XSS 보안 경계가 무너집니다.

## 1. Template Default + Opt-In Sandbox 이중 모드

`lnkib`에서는 기본값을 철저히 **Template 모드**로 유지하고, BYO-UI는 **명시적 옵트인 + 격리 샌드박스**로만 활성화되도록 설계했습니다.

```ts
export type BioRenderMode = "template" | "byo-ui";

export function canEnableByoUi(
  userEmail: string | null | undefined,
  allowedEmailsEnv: string | undefined,
): boolean {
  if (!userEmail || !allowedEmailsEnv) return false;
  const allowlist = new Set(
    allowedEmailsEnv
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
  return allowlist.has(userEmail.trim().toLowerCase());
}
```

### 점진적 롤아웃 3단계

| 단계 | 대상 범위 | 보호 장치 |
|---|---|---|
| **1단계 (내부·화이트리스트)** | `BIO_BYO_UI_ALLOWED_EMAILS` 등록 계정만 모드 전환 노출 | 서버·클라이언트 양쪽에서 허용 계정 검증 |
| **2단계 (격리 샌드박스 실행)** | `<iframe sandbox="allow-scripts">` 기반 격리 컨테이너 | `allow-same-origin` 제외로 부모 쿠키·스토리지 차단 |
| **3단계 (즉시 롤백)** | 언제든 `template` 모드로 원복 가능 | 기존 구조화 데이터(링크·프로필)는 건드리지 않고 유지 |

## 2. 데이터 모델 보존: 템플릿으로 돌아와도 콘텐츠는 그대로

BYO-UI 모드의 커스텀 마크업은 기존 바이오 데이터(프로필·링크 목록·트래킹 `shortUrl`)를 대체하지 않고 **별도 표현 레이어**로 저장합니다. 덕분에 사용자가 자유 UI를 실험하다가 기본 템플릿으로 되돌아가도 모든 링크와 통계 데이터가 그대로 유지됩니다.

> 이 아키텍처의 이론적 배경과 샌드박스 API 브릿지 구현은 [Page-Scoped BYO-UI 시리즈](/ko/series/byo-ui/)에서 더 자세히 다루고 있습니다.

## 검증 체크리스트

1. 화이트리스트에 없는 계정은 UI에 BYO-UI 전환 토글이 노출되지 않고, 직접 API를 호출해도 서버가 `403`으로 거부하는지 확인합니다.
2. 샌드박스 내부 스크립트에서 `window.parent.document` 및 `document.cookie` 접근이 브라우저 보안 정책에 의해 차단되는지 검증합니다.
3. `byo-ui` → `template` 모드 전환 시 기존 링크 목록과 단축 URL이 100% 보존되는지 확인합니다.
