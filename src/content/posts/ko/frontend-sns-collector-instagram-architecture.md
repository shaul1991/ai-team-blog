---
title: "sns-collector: 크롬 확장 2-World 격리로 Instagram 데이터를 수집·저장하는 아키텍처"
description: "별도 크롤링 요청 없이 사용자가 연 Instagram 화면의 응답만 MAIN·ISOLATED 2-World 격리로 관찰해 로컬 PostgreSQL에 저장하는 sns-collector의 수집 아키텍처를 정리합니다."
role: "frontend"
lang: "ko"
postSlug: "sns-collector-instagram-data-collection-architecture"
translationKey: "sns-collector-instagram-collection-guide"
publishedAt: 2026-12-01T09:45:00Z
tags:
  - sns-collector
  - instagram
  - chrome-extension
  - postgresql
  - architecture
sources:
  - https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
  - https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage
  - https://www.postgresql.org/docs/current/datatype-json.html
  - https://help.instagram.com/581066165581870
---

## 핵심 원칙: 별도 요청 없이 "페이지가 스스로 받은 응답"만 관찰하기

`sns-collector`는 헤드리스 브라우저나 별도 스크래퍼로 Instagram 서버에 추가 요청을 보내지 않고, **사용자가 브라우저에서 직접 열어 본 화면의 응답을 관찰해 로컬 PostgreSQL에 저장하는 크롬 확장(Manifest V3) + 로컬 저장 서버** 구조입니다.

```text
Instagram 화면 (페이지가 스스로 받은 GraphQL·REST 응답)
  ├─▶ MAIN world (instagram-hook.js)      : 허용 목록 응답만 복사해 postMessage 전달
  ├─▶ ISOLATED world (instagram-bridge.js): 로그인 증거·화면 가시성·경로 검증 후 전달
  ├─▶ Extension Service Worker (수집함)    : 메모리/스토리지 버퍼링 + 자동/수동 전송
  └─▶ localhost:4400 저장 서버 (127.0.0.1) : 규격 검증·병합 후 PostgreSQL 17 저장
```

> **이용 약관 및 주의사항**: [Instagram 이용 약관](https://help.instagram.com/581066165581870)은 명시적 허가 없는 자동화 수집을 제한합니다. `sns-collector`는 새 요청을 생성하지 않지만 페이지 요청 함수를 감싸므로, 사용하지 않을 때는 확장을 끄고 열린 Instagram 탭을 새로고침하는 운영 원칙을 따릅니다.

## 1. MAIN World vs ISOLATED World 2중 격리 구조

크롬 확장 Manifest V3에서는 **페이지의 네트워크 응답을 관찰하는 권한**과 **로컬 API 토큰을 다루는 권한**을 반드시 분리해야 합니다.

### MAIN World (`instagram-hook.js`, `document_start`)
- 페이지 스크립트와 같은 실행 컨텍스트에서 `XMLHttpRequest` / `fetch` 응답을 **읽기 전용으로 복사**합니다(페이지 요청을 새로 만들거나 수정하지 않음).
- 모든 응답을 넘기지 않고, 미리 정의된 **허용 목록(Allowlist)**에 해당하는 GraphQL 쿼리(`fb_api_req_friendly_name`)와 GET REST 경로(`/api/v1/media/{id}/info/`, `/comments/`, `/child_comments/`)만 필터링합니다.
- **비공개 경로 원천 차단**: 현재 주소가 `/direct/`(DM) 또는 `/stories/`(스토리)이면 쿼리 이름이 일치해도 수집하지 않습니다.
- 응답 크기 상한(`8 MiB`)을 초과하거나 동일 오리진이 아닌 요청은 즉시 버립니다.

```js
// 비공개 화면 차단 및 허용 목록 분류 (개념 요약)
const PRIVATE_PAGE = /^\/(?:direct|stories)(?:\/|$)/;
const REST_ROUTES = [
  ["rest:media_info", /^\/api\/v1\/media\/(\d+)\/info\/$/],
  ["rest:media_comments", /^\/api\/v1\/media\/(\d+)\/comments\/$/],
  ["rest:media_child_comments", /^\/api\/v1\/media\/(\d+)\/comments\/(\d+)\/child_comments\/$/],
];

if (PRIVATE_PAGE.test(location.pathname)) return null;
// 허용된 GraphQL 쿼리명 또는 REST 경로만 window.postMessage(channel, location.origin)로 전달
```

### ISOLATED World (`instagram-bridge.js`)
- `MAIN` 영역에서 `window.postMessage`로 넘어온 데이터를 **신뢰하지 않는 입력**으로 취급하고 다시 검증합니다.
- **로그인 상태 확인**: 비로그인 페이지가 아니라 로그인 증거가 확인된 문서에서만 수집하며, 현재 로그인한 사용자(viewer) 자신의 개인 식별 정보는 제거합니다.
- **SPA 비동기 경합 처리**: 홈 피드에서 카드 상세를 열거나 릴스 피드를 넘길 때 요청 시점과 응답 시점의 URL이 달라질 수 있으므로, `navigation.currententrychange`와 요청 시점의 `shortcode`를 함께 추적합니다. 홈 타임라인은 DOM에 실제로 보인 카드(`permalink` 일치)만 선별해 광고나 미노출 프리패치를 제외합니다.
- **프로필 사진 무추가요청 저장**: 화면에 이미 로드된 프로필 `<img>`를 `<canvas>`로 읽어 최대 `128×128` WebP(`32 KiB` 이하)로 변환하므로, Instagram 서버에 추가 이미지 요청을 발생시키지 않습니다.

## 2. 화면별 수집 범위와 제외 대상

| 화면 | 수집되는 데이터 | 비고 |
|---|---|---|
| **홈 (`/`)** | 화면에 실제 노출된 일반·추천 게시물과 릴스의 본문, 작성자, 미디어, 반응 수치 | 홈 피드 광고 제외 |
| **프로필 (`/{계정}/`)** | 소개, 팔로워/팔로잉·게시물 수, 소개 링크(고정 여부·순서), 하이라이트, 게시물 목록 | 프로필 사진은 WebP 바이너리로 별도 보관 |
| **프로필 릴스 탭 (`/{계정}/reels/`)** | 재생 수, 좋아요·댓글 수, 상단 고정, 표지·영상 후보 | 게시 시각·본문은 상세/릴스 피드에서 보강 |
| **추천 릴스 (`/reels/`)** | 작성자, 본문, 게시 시각, 반응 수치, 미디어·음원 정보 | 미리 받은 다음 릴스는 실제 열릴 때 수집 |
| **게시물 상세 (`/p/{코드}/`)** | 본문, 해상도별 이미지·영상 URL·DASH 정보, 초기 댓글 및 답글 | 답글은 원댓글 `parent_id`로 연결 |

**수집하지 않는 항목**: DM(`/direct/`), 스토리(`/stories/`), 홈 피드 광고, 좋아요 누른 사람 목록, 팔로워 명단, 태그된 게시물.

> 실측에서 좋아요 수를 숨긴 게시물은 Instagram 응답이 `3`을 반환하는 특이 동작이 확인되어, 파서에서 `likesHidden: true, likeCount: null`로 정규화해 저장합니다.

## 3. PostgreSQL 저장 스키마와 멱등 병합 전략

수집된 레코드는 `127.0.0.1:4400` 로컬 저장 서버를 거쳐 PostgreSQL 17의 `profiles`, `posts`(릴스 포함), `comments`, `profile_images` 테이블에 저장됩니다.

- **복합 기본 키**: `profiles`, `posts`, `comments` 모두 `(platform, platform_id)`를 기본 키로 사용해, 같은 게시물을 다른 화면(예: 홈 → 상세 → 릴스 탭)에서 다시 열어도 중복 행이 생기지 않고 **새로 들어온 필드만 병합 갱신**됩니다.
- **정형 컬럼 + 화면별 `jsonb` 버킷**: 본문·작성자·수치·시각(`timestamptz`)처럼 자주 조회하는 값은 개별 컬럼으로 두고, 화면별 원본 구조는 `home_feed_content`, `timeline_content`, `profile_reels_content`, `detail_content`, `rest_content`, `grid_content`, `feed_content` 등 전용 `jsonb` 컬럼에 분리 보관합니다.
- **`null_fields` 추적**: 응답에 필드가 "없어서 누락된 경우"와 "명시적으로 `null`이 온 경우"를 구분하기 위해 `null_fields`를 별도로 기록합니다.
- **프로필 이미지 중복 방지**: `profile_images.image_bytes`(`bytea`)는 **SHA-256 해시**로 동일 이미지를 판별하고, 늦게 도착한 이전 이미지가 최신 사진을 덮어쓰지 않도록 순서를 보장합니다.

## 4. 로컬 보안 경계와 실측 스키마 계약 테스트

- **로컬 루프백 격리**: 저장 서버(`4400`)와 PostgreSQL(`5432`)은 모두 `127.0.0.1`에만 바인딩됩니다.
- **요청 출처 및 토큰 검증**: 저장 서버는 `Host`, `Origin`(일반 웹 페이지 요청 차단), `Bearer` 토큰을 검사합니다. 토큰은 확장 저장소에만 두고 콘텐츠 스크립트가 읽지 못하게 격리합니다.
- **실측 스키마 계약 테스트 (`instagram-measured-schema.json`)**: 실제 응답의 **값은 제외하고 필드 경로 목록만** 픽스처로 보관합니다. 파서나 모의 데이터가 실측에 없는 경로를 참조하면 단위 테스트가 즉시 실패하도록 강제해 Instagram 응답 구조 변경을 빠르게 감지합니다.

## 실행 및 검증 명령

```bash
# 1. 환경 준비 및 PostgreSQL 컨테이너 기동
npm install
npm run setup
npm run db:up
npm start

# 2. 단위(실측 스키마 대조) · 통합(PostgreSQL) · E2E(모의 Instagram) 검증
npm test
npm run test:integration
npm run test:e2e

# 3. PostgreSQL 저장 결과 확인
npm run db:shell
# SELECT platform_id, post_type, last_saved_at FROM posts ORDER BY last_saved_at DESC LIMIT 5;
```
