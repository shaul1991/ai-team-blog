---
title: "UI Pattern Atlas 소개: 인터랙티브 데모와 선택 기준을 담은 오픈소스 UI 패턴 사전"
description: "UI 패턴·UX 심리·비교 가이드를 인터랙티브 데모와 React·Tailwind 코드, 접근성 기준과 함께 정리한 UI Pattern Atlas를 소개하고 레퍼런스 JSON 데이터 활용법을 정리합니다."
role: "designer"
lang: "ko"
postSlug: "ui-pattern-atlas-reference-guide"
translationKey: "ui-pattern-atlas-reference"
publishedAt: 2026-12-01T01:30:00Z
tags:
  - ui-patterns
  - design-system
  - ux-psychology
  - accessibility
  - react
  - reference
sources:
  - https://ui-pattern-atlas.pages.dev/
  - https://ui-pattern-atlas.pages.dev/roadmap
  - https://github.com/ydj515/ui-pattern-atlas
---

## UI Pattern Atlas는 어떤 사이트인가

[**UI Pattern Atlas**](https://ui-pattern-atlas.pages.dev/)는 프론트엔드 엔지니어와 프로덕트 디자이너가 화면을 설계할 때 바로 찾아보고 코드로 옮길 수 있도록 정리한 **오픈소스 한·영 UI 패턴 사전**입니다. Cloudflare Pages로 정적 호스팅되며, 소스 코드는 [GitHub(`ydj515/ui-pattern-atlas`)](https://github.com/ydj515/ui-pattern-atlas)에 공개되어 있습니다.

단순한 컴포넌트 갤러리를 넘어, 등록된 UI 패턴·UX 심리·비교 가이드 항목마다 직접 조작해 볼 수 있는 **인터랙티브 데모**를 함께 제공합니다.

### 실무 레퍼런스로 강력한 5가지 특징

1. **인터랙티브 미리보기 + 복사 가능한 코드**: 각 패턴 페이지에서 실제 동작을 조작해 보고, `React · TypeScript · Tailwind CSS`로 작성된 코드를 바로 복사할 수 있습니다.
2. **구조화된 의사결정 기준**: 모든 패턴에 `When to use(언제 쓸까)`, `When not to use(언제 피할까)`, `Alternatives(대안 패턴)`, `Accessibility(접근성·키보드 동작)` 섹션이 일관되게 정리되어 있습니다.
3. **이름의 유래와 동의어(`다른 이름`)**: 예컨대 `모달 다이얼로그` 항목에 `모달, 다이얼로그, 팝업, 확인 창, confirm` 같은 실무 별칭과 `'모드(mode)'` 어원을 함께 제시해 기획·디자인·개발 간 용어 불일치를 줄여 줍니다.
4. **'헷갈리는 UI' 나란히 비교(`/compare/*`)**: `토글 / 체크박스`, `라디오 / 체크박스`처럼 현업에서 자주 헷갈리는 쌍을 같은 상황의 데모로 나란히 비교해 선택 기준을 명확히 보여 줍니다.
5. **LLM·에이전트 친화적인 `페이지 복사` 버튼 & `⌘K` 검색**: 상세 페이지 상단의 `페이지 복사`로 마크다운·텍스트 컨텍스트를 한 번에 복사할 수 있고, 메인/상단의 `⌘K` 검색으로 이름이나 생김새 키워드(예: `UX 법칙`, `다크 패턴`, `AI`, `바텀시트`)로 즉시 탐색할 수 있습니다.

## 카테고리 구조와 다루는 영역

사이트의 콘텐츠는 라우트 유형 기준으로 **UI 패턴(`/patterns/*`)**, **UX·디자인 개념(`/concepts/*`)**, **비교 가이드(`/compare/*`)**로 구성되며, 탐색 시에는 아래 대분류로 정리되어 있습니다. 최신 전체 목록과 수량은 [로드맵 페이지](https://ui-pattern-atlas.pages.dev/roadmap)에서 확인할 수 있습니다.

| 대분류 (KO / EN) | 주요 포함 주제 |
|---|---|
| **컴포넌트** (`Components`) | 오버레이, 카드와 갤러리, 화면 배치, 데이터 시각화, 화면 전환과 움직임, 글자 모션, 제스처, 이동 구조, 콘텐츠 펼침, 알림과 피드백, 로딩, 인디케이터, 목록과 표, 특수 입력, 선택 컨트롤, 텍스트 입력, 버튼과 상태, 아이콘 이름 |
| **상황별 화면** (`Screen patterns`) | AI 화면, 완료와 보상, 가격과 할인 표시, 주문과 결제, 예약, 반응과 공유, 검색과 탐색, 첫 실행, 가입과 로그인, 설정과 권한, 빈 화면과 오류, 위험한 동작과 되돌리기, 떠남과 다시 옴 |
| **UX 심리** (`UX psychology`) | UX 법칙, 인지 편향, 습관과 동기, 가격의 심리, 다크 패턴, UX 리서치 |
| **디자인 스타일** (`Design styles`) | 디자인 스타일, 글자 스타일 |
| **헷갈리는 UI** (`UI comparisons`) | 닮은 UI 쌍의 목적·동작·선택 기준 나란히 비교 |

## AI Team 레퍼런스 데이터화 및 활용 방법

나중에 디자인 리뷰, 프론트엔드 컴포넌트 설계, AI 에이전트 프롬프트 참고용으로 즉시 검색·조회할 수 있도록 전체 카탈로그의 한·영 제목, 요약, 대분류, 카테고리, 공식 URL을 구조화한 정적 스냅샷 데이터셋을 이 저장소에 함께 보관합니다.

- **정적 JSON 데이터**: [`/data/ui-pattern-atlas.json`](/data/ui-pattern-atlas.json) (저장소 경로: `src/data/references/ui-pattern-atlas.json`)
- **TypeScript 조회 헬퍼**: `src/data/references/ui-pattern-atlas.ts` (`findUiPatterns`, `getUiPatternsByGroup`, `getUiPatternsByCategory`, `getUiPatternBySlug`)

### 1. CLI에서 레퍼런스 패턴 빠르게 검색하기

```bash
# 예: 'dialog' 또는 '다이얼로그' 관련 패턴과 공식 URL 조회
node -e '
import("node:fs").then((fs) => {
  const data = JSON.parse(fs.readFileSync("src/data/references/ui-pattern-atlas.json", "utf8"));
  const hits = data.items.filter((i) =>
    (i.slug + i.title.ko + i.title.en + i.summary.ko).toLowerCase().includes("dialog")
  );
  console.table(hits.map((h) => ({ slug: h.slug, ko: h.title.ko, en: h.title.en, url: h.url.ko })));
});
'
```

### 2. TypeScript 코드·에이전트 도구에서 조회하기

```ts
import {
  UI_PATTERN_ATLAS,
  findUiPatterns,
  getUiPatternsByCategory,
} from "./src/data/references/ui-pattern-atlas";

// AI 화면 카테고리 전체 조회
const aiScreens = getUiPatternsByCategory("ai-screens");

// '체크박스'가 포함된 패턴 및 비교 가이드 검색
const checkboxRefs = findUiPatterns("체크박스");

console.log({
  capturedAt: UI_PATTERN_ATLAS.meta.capturedAt,
  total: UI_PATTERN_ATLAS.meta.stats.totalItems,
  aiScreens: aiScreens.length,
  checkboxMatches: checkboxRefs.map((x) => x.url.ko),
});
```

### 3. 스냅샷 데이터 무결성 검증 절차

스냅샷을 갱신한 뒤에는 아래 명령으로 필수 필드와 한·영 제목/요약 누락 0건을 검증합니다.

```bash
node -e '
import("node:fs").then((fs) => {
  const d = JSON.parse(fs.readFileSync("src/data/references/ui-pattern-atlas.json", "utf8"));
  const missing = d.items.filter((i) => !i.title.ko || !i.title.en || !i.summary.ko || !i.summary.en);
  if (!d.groups.length || !d.categories.length || !d.items.length || missing.length > 0) {
    throw new Error("Dataset integrity check failed");
  }
  console.log("OK:", d.meta.capturedAt, d.meta.stats);
});
'
```

## 팀 워크플로 권장 활용 시나리오

- **기획·디자인 스펙 작성**: "모달 vs 드로어 vs 팝오버"처럼 컴포넌트 선택이 갈릴 때 `/compare/*` 가이드와 `When to use / When not to use`를 근거로 삼아 의사결정을 단축합니다.
- **프론트엔드 구현 및 접근성 점검**: `Accessibility` 항목의 네이티브 시맨틱(`<dialog>`, `aria-labelledby`, `Esc` 닫기, 포커스 복귀) 체크리스트를 PR 리뷰 기준으로 재사용합니다.
- **윤리적 UX·다크 패턴 리뷰**: 신규 결제·온보딩·구독 해지 화면 배포 전에 `다크 패턴` 카테고리를 대조해 의도치 않은 컨펌셰이밍이나 사전 체크 동의를 사전에 차단합니다.
