---
title: "Page-Scoped BYO-UI 정의: 클라이언트 자원으로 UI를 자유롭게 조립하는 모델"
description: "양산형 웹 빌더와 고정 SaaS UI를 넘어, 공급자는 허용 페이지와 API 사용권만 대여하고 사용자가 브라우저 자원으로 독창적인 UI를 구성하는 BYO-UI 정의입니다."
role: "designer"
lang: "ko"
postSlug: "page-scoped-client-hosted-byo-ui-definition"
translationKey: "byo-ui-manifesto-definition"
publishedAt: 2026-11-28T13:40:00Z
series: "byo-ui"
seriesOrder: 1
tags:
  - byo-ui
  - malleable-software
  - product-design
  - client-hosted
  - architecture
sources:
  - https://byo-ui.com/
  - https://www.inkandswitch.com/essay/malleable-software/
  - https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
---

## 양산형 웹 빌더와 고정된 SaaS UI의 한계

지금까지의 웹 소프트웨어는 두 극단 사이에 머물러 있었습니다. 공급자가 만든 고정 UI에 사용자가 몸을 맞추는 **전통적 SaaS**, 혹은 미리 정해둔 블록 안에서만 조립하는 **양산형 웹 빌더**입니다.

하지만 생성형 모델로 누구나 코드를 만들 수 있는 시대에는 **창의성과 독창성, 남들이 생각하지 못한 워크플로**가 사람의 가장 강력한 무기가 됩니다. 미리 정해둔 컴포넌트 블록으로 표현을 제한해 버리면, 결국 플랫폼 제작자가 상상한 범위 안에서만 일하게 됩니다.

## BYO-UI의 새로운 정의: Page-Scoped, Client-Hosted BYO-UI

우리가 정의하는 **Page-Scoped, Client-Hosted BYO-UI**는 다음과 같습니다.

> **공급자는 검증된 백엔드 자원(API)의 사용권(Lease)과 실행이 허용된 특정 페이지 경계(예: `/my-page`)만 대여하고, 사용자는 별도 서버 호스팅 없이 자신의 브라우저 자원(크롬 익스텐션 또는 커스텀 번들)으로 UI·UX를 제약 없이 구성해 사용하는 소프트웨어 모델.**

한 문장으로 요약하면 **“서버는 권한과 경계만 빌려주고, 화면은 사람과 모델이 그린다”**입니다.

## 기존 개념과의 계보 및 차별점

이 모델은 이미 등장한 두 흐름의 빈틈을 하나로 메웁니다.

| 구분 | 기존 B2B BYO-UI | Malleable Software | **Page-Scoped, Client-Hosted BYO-UI** |
|---|---|---|---|
| 핵심 주체 | 기업 개발팀 (별도 프론트 앱 구축) | 개인 사용자 (비공식 브라우저 DOM 패치) | **공급자(권한·경계) + 사용자(자유 UI)** |
| 프론트 호스팅 | 고객사가 별도 서버·배포 운영 | 사용자 브라우저 (무허가 덧칠) | **사용자 브라우저 자원 활용 (Zero-Hosting)** |
| 보안·권한 경계 | 장기 API 키 또는 별도 OAuth 앱 | 공급자 협조 없어 깨짐·권한 충돌 | **공식 허용 페이지(`/my-page`) + 단기 API 사용권** |
| UI 표현 자유도 | 높음 (단, 초기 구축 비용 큼) | 높음 (단, 대상 DOM 변경에 취약) | **100% 자유 (고정 블록 제약 없음)** |

- 기존 **BYO-UI**가 "고객사가 프론트엔드 서버까지 직접 운영하는 Headless B2B"에 가까웠다면,
- **Malleable Software**(Ink & Switch · Geoffrey Litt)는 "공급자 허락 없이 브라우저 익스텐션으로 남의 DOM을 고쳐 쓰는 개인 실험"에 가까웠습니다.
- **Page-Scoped, Client-Hosted BYO-UI**는 공급자가 공식적으로 **특정 페이지 경계와 API 사용권**을 열어주고, 클라이언트는 자기 브라우저 자원만으로 호스팅 부담 없이 독창적인 인터페이스를 실행하는 실용적 결합 모델입니다.

## BYO-UI 시리즈 전체 구성

이 정의를 실제 엔지니어링 구현으로 풀어낸 3편의 기술 문서를 함께 참고할 수 있습니다.

1. **[1편 · Frontend] 크롬 익스텐션 DOM 조작과 사내 API 연결**: [업무 화면 개인화와 최소 권한 Manifest V3](/ko/frontend/chrome-extension-personalized-work-ui-corporate-api/)
2. **[2편 · Frontend] 백지 셸과 격리 샌드박스 API 브릿지**: [고정 UI 블록 없이 창의성을 지키는 확장 구조](/ko/frontend/blank-canvas-sandbox-capability-bridge-internal-tools/)
3. **[3편 · Backend] API 사용권 대여와 특정 페이지 한정 접근 통제**: [`/my-page` 전용 단기 토큰·Path 쿠키·Fetch Metadata 3중 방어](/ko/backend/byo-ui-capability-lease-page-scoped-api-gateway/)

## 도입 원칙: 작게 시작하고 경계만 단단히 지키기

처음부터 거대한 커스텀 플랫폼을 구축할 필요는 없습니다.
1. 당장은 **크롬 익스텐션 폴더/ZIP 파일 공유**와 **승인된 사내 API**로 시작해 실제 현업의 창의적인 UI 사례를 모읍니다.
2. 반복적으로 쓰이는 API는 **페이지 한정 단기 사용권과 감사 로그**로 경계를 표준화합니다.
3. 디자인 시스템은 사용자를 가두는 울타리가 아니라, **원할 때 가져다 쓸 수 있는 선택형 재료**로만 제공합니다.
