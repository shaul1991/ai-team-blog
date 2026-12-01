---
title: "UnoCSS 완전 가이드: 즉석 온디맨드 Atomic CSS 엔진과 Tailwind v4 비교"
description: "프레임워크가 아닌 Atomic CSS 엔진 UnoCSS의 아키텍처, presetWind4·Attributify·Icons 프리셋, Astro·Vite 설정과 Tailwind v4 선택 기준을 정리합니다."
role: "frontend"
lang: "ko"
postSlug: "unocss-instant-on-demand-atomic-css-engine"
translationKey: "unocss-atomic-css-engine-guide"
publishedAt: 2026-12-01T02:00:00Z
tags:
  - unocss
  - atomic-css
  - css
  - tailwind
  - vite
  - astro
sources:
  - https://unocss.dev/guide/
  - https://unocss.dev/presets/wind4
  - https://unocss.dev/integrations/astro
  - https://github.com/unocss/unocss
---

## UnoCSS는 무엇인가: 프레임워크가 아닌 Atomic CSS 엔진

[**UnoCSS**](https://unocss.dev/guide/)는 Anthony Fu가 만든 **즉석 온디맨드(Instant On-Demand) Atomic CSS 엔진**입니다. 흔히 Tailwind CSS의 대안으로 소개되지만, 본질적인 차이는 **코어 자체에는 기본 유틸리티 클래스가 하나도 들어 있지 않다**는 점입니다.

- 무거운 CSS AST 파싱 대신 **초고속 정규식 기반 스캐너**로 소스 코드를 읽어 필요한 CSS만 밀리초 단위로 생성합니다.
- 모든 유틸리티, 변형자(variant), 단축 조합(shortcut), 변환기(transformer)는 **프리셋(Preset)**과 **규칙(Rule)**으로 조립합니다.
- 즉, Tailwind 문법을 그대로 쓰고 싶으면 Tailwind 호환 프리셋을 꽂고, 팀 고유의 디자인 토큰·아이콘·속성 문법까지 하나의 `uno.config.ts`로 통합할 수 있습니다.

## 핵심 프리셋(Presets)과 변환기(Transformers)

UnoCSS의 실무 생산성은 공식 프리셋과 변환기를 필요한 만큼 조합할 때 드러납니다.

| 분류 | 패키지 | 역할 및 특징 |
|---|---|---|
| **프리셋** | `@unocss/preset-wind3` | Tailwind CSS v3 / Windi CSS 호환 프리셋 (기존 `preset-uno`·`preset-wind`의 정식 후속) |
| **프리셋** | `@unocss/preset-wind4` | Tailwind CSS v4 호환 프리셋 (`oklch` 색상 체계, 온디맨드 CSS 변수 수집, 좌→우 variant 스택, 기본 리셋 내장) |
| **프리셋** | `@unocss/preset-mini` | 필수 규칙과 변형자만 담은 최소 코어 (`preset-wind3`·`preset-wind4`의 기반) |
| **프리셋** | `@unocss/preset-attributify` | 긴 `class="..."` 대신 HTML 속성으로 유틸리티를 작성하는 **Attributify Mode** 지원 |
| **프리셋** | `@unocss/preset-icons` | **Iconify** 기반 순수 CSS 아이콘(`i-carbon-logo-github` 등)을 클라이언트 JS 번들 추가 없이 온디맨드 생성 |
| **변환기** | `@unocss/transformer-variant-group` | `hover:(bg-emerald-700 text-white font-bold)`처럼 공통 변형자를 괄호로 묶어 작성 |
| **변환기** | `@unocss/transformer-directives` | 일반 CSS/SCSS 파일 안에서 `@apply`, `@screen`, `theme()` 지시어 사용 |
| **변환기** | `@unocss/transformer-compile-class` | 반복되는 유틸리티 그룹을 빌드 시 단일 정적 클래스로 압축 |
| **변환기** | `@unocss/transformer-attributify-jsx` | JSX/TSX에서 `<div flex />` 같은 불리언 속성이 깨지지 않도록 보정 |

### Attributify Mode와 Variant Group 예시

```html
<!-- 기본 class 방식 -->
<button class="px-4 py-2 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 hover:shadow">
  저장하기
</button>

<!-- Attributify + Variant Group 조합 -->
<button
  p="x-4 y-2"
  rounded-lg
  bg="emerald-700"
  text="white"
  class="hover:(bg-emerald-800 shadow)"
>
  저장하기
</button>
```

> Attributify 속성이 네이티브 HTML 속성과 충돌할 수 있는 프로젝트에서는 `presetAttributify({ prefix: 'un-' })` 옵션으로 접두사를 강제하는 것이 안전합니다.

## Astro · Vite 프로젝트 적용 예시

Astro는 내부적으로 Vite를 사용하므로 공식 통합 패키지 `@unocss/astro`로 바로 연결할 수 있습니다.

### 1. 패키지 설치

```bash
npm install -D unocss @unocss/astro @unocss/preset-wind4 @unocss/preset-icons @unocss/transformer-variant-group
```

### 2. `astro.config.mjs` 등록

```js
import { defineConfig } from "astro/config";
import UnoCSS from "unocss/astro";

export default defineConfig({
  integrations: [
    UnoCSS({
      injectReset: true, // presetWind4 사용 시 내장 리셋과 중복되지 않도록 확인
    }),
  ],
});
```

### 3. `uno.config.ts` 작성 (프리셋 + 커스텀 규칙 + 숏컷)

```ts
import {
  defineConfig,
  presetWind4,
  presetAttributify,
  presetIcons,
  transformerVariantGroup,
  transformerDirectives,
} from "unocss";

export default defineConfig({
  presets: [
    presetWind4(),
    presetAttributify({ prefix: "un-" }),
    presetIcons({
      scale: 1.2,
      warn: true,
    }),
  ],
  transformers: [
    transformerVariantGroup(),
    transformerDirectives(),
  ],
  shortcuts: {
    "btn-primary":
      "inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 text-white font-semibold hover:bg-emerald-800 transition",
    "surface-card":
      "bg-white border border-slate-200 rounded-xl p-5",
  },
  rules: [
    [/^text-fluid-(\d+)$/, ([, n]) => ({ "font-size": `clamp(1rem, ${Number(n) / 10}vw, 2rem)` })],
  ],
});
```

> Astro에서 React·Vue·Svelte 컴포넌트를 `client:only`로 렌더링할 때는 해당 파일이 `components/` 아래에 있거나 `uno.config.ts`의 `content.filesystem`에 포함되도록 설정해야 스캐너가 클래스를 놓치지 않습니다.

## Tailwind CSS v4 (Oxide) vs UnoCSS (`presetWind4`)

Tailwind CSS v4가 Rust 기반 **Oxide 엔진**과 CSS-first 설정(`@theme`)을 도입하면서, 두 도구의 속도 차이는 크게 줄었고 **설계 철학과 확장 방식의 차이**가 핵심 선택 기준이 되었습니다.

| 비교 항목 | Tailwind CSS v4 (Oxide) | UnoCSS (`presetWind4`) |
|---|---|---|
| **엔진 코어** | Rust 기반 Oxide + Lightning CSS | TypeScript/JavaScript 기반 Vite 네이티브 엔진 |
| **설정 방식** | CSS-first (`@theme`, `@utility`, CSS 변수 중심) | TypeScript 설정 (`uno.config.ts` 중심) |
| **기본 유틸리티** | Tailwind 표준 디자인 시스템 내장 | 코어 비어 있음 (프리셋·규칙·변환기 자유 조합) |
| **아이콘·문법 확장** | 별도 아이콘 라이브러리·표준 문법 유지 | `presetIcons`(순수 CSS 아이콘), `Attributify`, `Variant Group` 기본 생태계 |
| **디버깅 도구** | 브라우저 DevTools의 CSS 변수·`@layer` 추적 | 개발 서버 내장 `/__unocss` Inspector로 실시간 매칭·생성 CSS 확인 |

## 검증 및 디버깅 절차

설정 후 실제로 필요한 유틸리티만 생성되는지 아래 두 가지 방법으로 검증할 수 있습니다.

1. **개발 서버 Inspector 확인**: `npm run dev` 실행 후 브라우저에서 `/__unocss` 경로에 접속해 매칭된 클래스, 적용된 숏컷, 최종 CSS 출력을 실시간으로 점검합니다.
2. **CLI 빌드 출력 확인**: 정적 HTML/컴포넌트를 스캔해 생성되는 CSS 크기를 직접 확인합니다.

```bash
npx unocss "src/**/*.{astro,tsx,ts,html}" -o /tmp/uno-check.css
wc -c /tmp/uno-check.css
```

## 언제 UnoCSS를 선택하면 좋은가

- **UnoCSS가 잘 맞는 경우**: Vite·Nuxt·Astro·Vue 기반 프로젝트에서 팀 고유의 규칙(정규식 커스텀 룰, 숏컷)을 TypeScript로 강력하게 조합하고 싶거나, 순수 CSS 아이콘(`presetIcons`)과 `Variant Group`·`Attributify` 같은 생산성 확장을 한 엔진으로 통합하고 싶을 때.
- **Tailwind CSS v4가 잘 맞는 경우**: 대규모 조직에서 CSS-first(`@theme`) 표준 문법과 가장 넓은 외부 컴포넌트 생태계(shadcn/ui 등)와의 100% 무마찰 호환이 최우선일 때.
