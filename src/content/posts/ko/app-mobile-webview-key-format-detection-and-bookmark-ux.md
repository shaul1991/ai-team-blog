---
title: "모바일 WebView 원탭 API 키 동기화: 포맷 기반 입력 감지와 북마크 편집 UX"
description: "외부 웹 페이지의 라벨 텍스트 변경에 깨지지 않는 키 포맷 기반 입력 필드 감지로 모바일 원탭 API 키 동기화를 구현하고 북마크 편집 모달 UX를 정리합니다."
role: "app"
lang: "ko"
postSlug: "mobile-webview-key-format-detection-and-bookmark-ux"
translationKey: "lnkib-part2-mobile-key-sync-bookmark"
publishedAt: 2026-12-01T03:00:00Z
series: "lnkib"
seriesOrder: 2
tags:
  - lnkib
  - mobile
  - webview
  - ux
  - app
sources:
  - https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage
  - https://lnkib.com/
---

## 모바일에서 외부 API 키를 복사·붙여넣기하게 만드는 마찰

모바일 앱에서 외부 파트너스 API 키(`Access Key`, `Secret Key`)를 연동할 때 사용자가 직접 브라우저를 열고, 두 개의 긴 16진수/UUID 문자열을 번갈아 복사해 앱 설정 화면에 붙여 넣는 과정은 이탈률이 매우 높습니다.

인앱 WebView의 키 발급 페이지 위에서 **“원탭 키 동기화”** 버튼을 제공하면 UX가 극적으로 좋아지지만, 외부 사이트의 DOM 구조는 예고 없이 바뀐다는 문제가 있습니다.

## 1. 취약한 라벨 텍스트 셀렉터 대신 키 포맷 기반 감지

초기 구현에서는 보통 `"Access Key"`, `"Secret Key"` 같은 주변 라벨 텍스트나 CSS 클래스명으로 `<input>`을 찾습니다. 하지만 외부 사이트가 문구를 한국어(`액세스 키`)로 바꾸거나 래퍼 `<div>`를 한 겹 추가하는 순간 셀렉터가 즉시 깨집니다.

더 견고한 접근은 **입력 필드 값 자체의 형식(포맷 패턴)**을 판별하는 것입니다.

```ts
const ACCESS_KEY_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SECRET_KEY_PATTERN = /^[0-9a-f]{40}$/i;

export function detectApiKeysFromInputs(values: string[]): {
  accessKey: string | null;
  secretKey: string | null;
} {
  let accessKey: string | null = null;
  let secretKey: string | null = null;

  for (const raw of values) {
    const v = raw.trim();
    if (!accessKey && ACCESS_KEY_PATTERN.test(v)) {
      accessKey = v;
    } else if (!secretKey && SECRET_KEY_PATTERN.test(v)) {
      secretKey = v;
    }
  }
  return { accessKey, secretKey };
}
```

### 두 방식 비교

| 기준 | 라벨 텍스트·CSS 클래스 의존 | 키 포맷 패턴 기반 감지 |
|---|---|---|
| **다국어·문구 변경** | 라벨 문구가 바뀌면 즉시 실패 | 언어·라벨 변경과 무관하게 동작 |
| **DOM 마크업 리팩터링** | 부모/형제 구조 변경 시 깨짐 | `<input>` 값 목록만 스캔하므로 내성 높음 |
| **오탐 방지** | 유사 라벨 충돌 가능 | UUID / 40-hex 길이·문자셋 엄격 검증 |

> 보안을 위해 원탭 동기화는 **사용자가 명시적으로 동기화 버튼을 탭했을 때만** 실행하며, 허용된 공식 키 발급 페이지 호스트(`allowlist`) 외의 도메인에서는 스크립트를 주입하지 않습니다.

## 2. 커스텀 북마크 편집 모드와 모달 UX

인앱 수집기의 빠른 이동 북마크를 관리할 때, 일반 탐색 모드와 편집 모드의 탭 동작이 모호하면 오작동이 잦아집니다.
- **탐색 모드**: 북마크 탭 → 해당 URL로 WebView 즉시 이동
- **편집 모드**: 북마크 탭 → 이동을 차단하고 **편집 모달(제목·URL 수정 및 삭제)**을 열어 안전한 수정 흐름 제공

모바일 화면에서는 작은 인라인 입력창보다 **명확한 저장/취소 버튼이 있는 전용 모달**이 키보드 올라옴(Soft Keyboard) 대응과 오타 방지에 훨씬 유리합니다.

## 검증 절차

1. 키 입력 필드의 라벨이 제거되거나 변경된 HTML 픽스처에서도 `detectApiKeysFromInputs`가 정확히 `accessKey`와 `secretKey`를 분리 추출하는지 단위 테스트합니다.
2. 허용되지 않은 호스트에서는 동기화 버튼이 비활성화되고 브릿지 메시지가 무시되는지 검증합니다.
