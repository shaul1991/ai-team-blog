---
title: "모바일 인앱 WebView 수집기 트러블슈팅: Safari UA·403 폴백과 단축 URL 보존"
description: "모바일 인앱 WebView에서 외부 커머스 페이지의 403 Access Denied를 대응하는 Safari UA·폴백 전략과 제휴 링크 변환 시 트래킹 shortUrl 보존 패턴을 정리합니다."
role: "app"
lang: "ko"
postSlug: "mobile-webview-collector-ua-403-shorturl"
translationKey: "lnkib-part1-mobile-webview-collector"
publishedAt: 2026-12-01T02:50:00Z
series: "lnkib"
seriesOrder: 1
tags:
  - lnkib
  - mobile
  - webview
  - affiliate
  - app
sources:
  - https://developer.apple.com/documentation/webkit/wkwebview
  - https://developer.android.com/develop/ui/views/layout/webapps/webview
  - https://lnkib.com/
---

## 모바일 인앱 WebView 수집기가 프로덕션에서 자주 깨지는 이유

크리에이터가 모바일 앱 안의 인앱 브라우저(WebView)로 상품 페이지를 탐색하고 원탭으로 링크를 수집하는 기능은 편리하지만, 실제 커머스·WAF 환경에서는 두 가지 고질적인 장애가 발생합니다.

1. **기본 WebView User-Agent에 대한 `403 Access Denied`**: iOS `WKWebView`나 Android `WebView`의 기본 UA 문자열에는 `Version/... Safari/...` 토큰이 빠지거나 `wv` 플래그가 포함되어, 대형 커머스 CDN/WAF가 자동화 봇으로 오인하고 `403` 차단 페이지를 내려줍니다.
2. **제휴 링크 변환 과정의 트래킹 단축 URL 유실**: 수집된 상품 URL을 제휴 링크(예: 파트너스 딥링크)로 변환해 저장할 때, 기존에 발급해 둔 서비스 자체의 클릭 트래킹 단축 URL(`shortUrl`) 필드를 덮어쓰거나 누락해 클릭 통계가 끊기는 회귀가 생깁니다.

## 1. 풀 모바일 Safari UA 지정과 403 차단 페이지 폴백

가장 먼저 WebView 인스턴스에 실제 모바일 브라우저와 동일한 전체 `User-Agent`를 지정하고, 그럼에도 WAF가 `403 Access Denied`를 응답할 때 사용자가 막다른 화면에 갇히지 않도록 **자동 폴백 경로**를 둡니다.

```ts
export const MOBILE_SAFARI_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) " +
  "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1";

export function isAccessDeniedResponse(statusCode: number, title: string): boolean {
  if (statusCode === 403) return true;
  return /access denied|blocked|forbidden/i.test(title);
}
```

### 폴백 흐름 설계

| 상황 | WebView 동작 | 사용자 경험 |
|---|---|---|
| 정상 200 응답 | 페이지 메타·상품 URL 추출 후 수집 버튼 활성화 | 인앱에서 즉시 원탭 수집 |
| 403 / Access Denied 감지 | 차단 안내 배너 표시 + **URL 직접 붙여넣기 / 외부 브라우저 열기** 액션 제공 | 빈 에러 화면 없이 수집 흐름 유지 |
| 리다이렉트 후 딥링크 이탈 | 허용 스킴(`http:`, `https:`) 외 커스텀 앱 스킴 가로채기 | 외부 앱으로 튕겨 나가는 현상 방지 |

## 2. 제휴 링크 변환 시 트래킹 `shortUrl` 불변성 유지

링크 수집 파이프라인에서 **목적지 URL(`destinationUrl`)**과 **서비스 트래킹 URL(`shortUrl`)**은 반드시 서로 다른 책임을 가진 필드로 분리해야 합니다.

```ts
export interface CollectedLink {
  originalUrl: string;
  affiliateUrl?: string;
  shortUrl: string; // 서비스 클릭 트래킹용 불변 단축 URL
  isAffiliateConverted: boolean;
}

export function applyAffiliateConversion(
  link: CollectedLink,
  convertedAffiliateUrl: string,
): CollectedLink {
  return {
    ...link,
    affiliateUrl: convertedAffiliateUrl,
    // 핵심 불변식: 목적지가 제휴 링크로 바뀌어도 shortUrl은 그대로 유지한다
    shortUrl: link.shortUrl,
    isAffiliateConverted: true,
  };
}
```

이렇게 목적지 URL만 갱신하고 `shortUrl`을 보존하면:
- 외부 채널에 이미 공유한 단축 링크가 깨지지 않고,
- 제휴 링크 변환 이후에도 서비스 내부 클릭 분석과 제휴 전환 추적을 동시에 유지할 수 있으며,
- UI에서는 `isAffiliateConverted` 플래그를 기준으로 제휴 링크 배지를 명확히 표시할 수 있습니다.

## 검증 체크리스트

1. **WebView UA 확인**: 테스트 엔드포인트에서 `navigator.userAgent`에 `Version/` 및 `Safari/`가 정상 포함되는지 확인합니다.
2. **403 폴백 시뮬레이션**: HTTP 403 응답 목(mock) 페이지 로드 시 폴백 안내와 외부 브라우저/직접 입력 경로가 즉시 표시되는지 검증합니다.
3. **단축 URL 불변성 단위 테스트**: `applyAffiliateConversion` 호출 전후로 `result.shortUrl === before.shortUrl`임을 단언(assert)합니다.
