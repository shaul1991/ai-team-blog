---
title: "UnoCSS Guide: Instant On-Demand Atomic CSS Engine vs Tailwind CSS v4"
description: "A practical guide to UnoCSS's preset-driven Atomic CSS engine, presetWind4, Attributify, pure CSS icons, Astro/Vite setup, and how it compares to Tailwind v4."
role: "frontend"
lang: "en"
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

## What UnoCSS Is: An Atomic CSS Engine, Not a Framework

[**UnoCSS**](https://unocss.dev/guide/)—created by Anthony Fu—is an **instant, on-demand Atomic CSS engine**. Unlike traditional utility frameworks, UnoCSS ships with **zero built-in core utilities**. Everything is composed from modular **presets**, **rules**, **shortcuts**, **variants**, and **transformers**.

- Instead of heavy CSS AST parsing, UnoCSS relies on fast regex-based scanning to generate only the exact CSS used in your source files in milliseconds.
- You can adopt Tailwind CSS v3 or v4 conventions via official presets while adding custom regex rules, reusable shortcuts, and pure CSS icons inside a single `uno.config.ts`.

## Core Presets and Transformers

UnoCSS shines when you compose only the official presets and syntax transformers your project actually needs.

| Category | Package | Role & Highlights |
|---|---|---|
| **Preset** | `@unocss/preset-wind3` | Tailwind CSS v3 / Windi CSS compatible preset (successor to `preset-uno` / `preset-wind`) |
| **Preset** | `@unocss/preset-wind4` | Tailwind CSS v4 compatible preset (OKLCH colors, on-demand CSS variable collection, left-to-right variant stacking, built-in reset) |
| **Preset** | `@unocss/preset-mini` | Minimal foundational subset powering `preset-wind3` and `preset-wind4` |
| **Preset** | `@unocss/preset-attributify` | **Attributify Mode** for grouping utilities as HTML attributes instead of long `class` strings |
| **Preset** | `@unocss/preset-icons` | **Iconify**-powered pure CSS icons (`i-carbon-logo-github`, etc.) with zero client-side JS overhead |
| **Transformer** | `@unocss/transformer-variant-group` | Groups shared variants cleanly, e.g. `hover:(bg-emerald-700 text-white font-bold)` |
| **Transformer** | `@unocss/transformer-directives` | Enables `@apply`, `@screen`, and `theme()` inside standard CSS/SCSS files |
| **Transformer** | `@unocss/transformer-compile-class` | Compiles repetitive utility groups into a single static class at build time |
| **Transformer** | `@unocss/transformer-attributify-jsx` | Fixes JSX/TSX boolean attribute compilation when using Attributify Mode |

### Attributify Mode & Variant Group Example

```html
<!-- Standard class list -->
<button class="px-4 py-2 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 hover:shadow">
  Save
</button>

<!-- Attributify + Variant Group -->
<button
  p="x-4 y-2"
  rounded-lg
  bg="emerald-700"
  text="white"
  class="hover:(bg-emerald-800 shadow)"
>
  Save
</button>
```

> In projects where utility attributes could collide with native HTML attributes, enable prefixing via `presetAttributify({ prefix: 'un-' })`.

## Astro & Vite Integration Setup

Because Astro runs on Vite, you can wire up UnoCSS with the official `@unocss/astro` integration.

### 1. Install Dependencies

```bash
npm install -D unocss @unocss/astro @unocss/preset-wind4 @unocss/preset-icons @unocss/transformer-variant-group
```

### 2. Register in `astro.config.mjs`

```js
import { defineConfig } from "astro/config";
import UnoCSS from "unocss/astro";

export default defineConfig({
  integrations: [
    UnoCSS({
      injectReset: true, // Verify reset behavior when using presetWind4's built-in reset
    }),
  ],
});
```

### 3. Define `uno.config.ts`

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

> When using `client:only` framework components (React, Vue, Svelte) in Astro, keep them under `components/` or explicitly include them in UnoCSS's `content.filesystem` configuration so the scanner extracts their classes reliably.

## Tailwind CSS v4 (Oxide) vs UnoCSS (`presetWind4`)

With Tailwind CSS v4 introducing the Rust-based **Oxide engine** and CSS-first `@theme` configuration, raw build speed is fast on both sides—making **configuration philosophy and extensibility** the main decision factors.

| Dimension | Tailwind CSS v4 (Oxide) | UnoCSS (`presetWind4`) |
|---|---|---|
| **Core Engine** | Rust (Oxide) + Lightning CSS | TypeScript / JavaScript (Vite-native) |
| **Configuration** | CSS-first (`@theme`, `@utility`, CSS variables) | TypeScript (`uno.config.ts`) |
| **Built-in Utilities** | Full Tailwind design system out of the box | Empty core—compose presets, rules, and transformers |
| **Syntax & Icons** | Standard Tailwind syntax + external icon libraries | First-class `presetIcons` (pure CSS), Attributify, Variant Groups |
| **Inspection** | Browser DevTools CSS variables & `@layer` cascade | Built-in `/__unocss` live Inspector in dev server |

## Verification & Debugging

After configuring UnoCSS, verify generated output in two ways:

1. **Dev Server Inspector**: Run `npm run dev` and open `/__unocss` in your browser to inspect matched tokens, expanded shortcuts, and generated CSS rules in real time.
2. **CLI Dry-Run Output**: Run the UnoCSS CLI against your source tree to measure the exact emitted stylesheet size.

```bash
npx unocss "src/**/*.{astro,tsx,ts,html}" -o /tmp/uno-check.css
wc -c /tmp/uno-check.css
```

## When to Choose UnoCSS

- **Choose UnoCSS** when you work in Vite, Astro, Nuxt, or Vue ecosystems and want full TypeScript control over custom regex rules, shortcuts, pure CSS icons (`presetIcons`), and ergonomic syntax transformers (`Variant Group`, `Attributify`).
- **Choose Tailwind CSS v4** when your team prioritizes CSS-first (`@theme`) configuration and zero-friction compatibility with the broadest third-party component ecosystem (such as shadcn/ui).
