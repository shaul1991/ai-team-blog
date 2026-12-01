---
title: "UI Pattern Atlas: An Open-Source UI Pattern Dictionary with Live Demos"
description: "An introduction to UI Pattern Atlas—interactive UI patterns, UX laws, and side-by-side comparisons with React/Tailwind code—plus a structured JSON reference."
role: "designer"
lang: "en"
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

## What UI Pattern Atlas Is

[**UI Pattern Atlas**](https://ui-pattern-atlas.pages.dev/en/) is an open-source, bilingual (Korean and English) **UI pattern dictionary** built for product designers and frontend engineers. Hosted statically on Cloudflare Pages and maintained on [GitHub (`ydj515/ui-pattern-atlas`)](https://github.com/ydj515/ui-pattern-atlas), it goes beyond a static screenshot gallery by pairing every pattern, UX concept, and comparison guide with an interactive live demo.

### Five Reasons It Works Well as a Daily Engineering Reference

1. **Interactive Demos + Copy-Ready Code**: Each pattern page provides a working preview alongside clean `React · TypeScript · Tailwind CSS` code ready to copy into a project.
2. **Structured Decision Criteria**: Every pattern consistently documents **When to use**, **When not to use**, **Alternatives**, and **Accessibility** (native semantics, ARIA relationships, keyboard shortcuts, and focus management).
3. **Aliases & Etymology**: Entries list common real-world aliases (for example, `Modal Dialog` lists modal, popup, confirm, dialog, alert dialog) and explain the origin of the term, helping design and engineering teams align on terminology.
4. **Side-by-Side UI Comparisons (`/en/compare/*`)**: Easily confused pairs such as `Switch / Checkbox` or `Radio Group / Checkbox` are demonstrated side by side in identical contexts so the selection rule is immediately obvious.
5. **LLM-Friendly Page Copy & `⌘K` Command Search**: Detail pages include a one-click page copy action that makes feeding pattern criteria into AI coding agents effortless, while `⌘K` search lets you filter by pattern name, visual shape, or concept.

## Catalog Taxonomy

Entries span three route types—**UI patterns (`/patterns/*`)**, **UX and design concepts (`/concepts/*`)**, and **UI comparisons (`/compare/*`)**—organized into the top-level groups below. See the live [Roadmap](https://ui-pattern-atlas.pages.dev/en/roadmap) for the up-to-date catalog index.

| Group | Topics Covered |
|---|---|
| **Components** | Overlays, Cards and galleries, Layout, Data visualization, Transitions and motion, Text motion, Gestures, Navigation, Disclosure, Notifications and feedback, Loading, Indicators, Lists and tables, Special input, Selection controls, Text input, Buttons and states, Icon names |
| **Screen patterns** | AI screens, Completion and rewards, Prices and discounts, Orders and payment, Booking, Reactions and sharing, Search and discovery, First run, Sign-up and sign-in, Settings and permissions, Empty states and errors, Risky actions and undo, Leaving and returning |
| **UX psychology** | UX laws, Cognitive biases, Habit and motivation, Pricing psychology, Dark patterns, UX research |
| **Design styles** | Design styles, Type styles |
| **UI comparisons** | Side-by-side comparison guides for look-alike UI controls |

## Structured Reference Dataset for Future Lookup

To make the catalog easy to query during design reviews, component architecture decisions, or AI-assisted UI generation, we captured a structured bilingual snapshot (group, category, Korean/English titles and summaries, route kind, and direct URLs) in this repository:

- **Static JSON Dataset**: [`/data/ui-pattern-atlas.json`](/data/ui-pattern-atlas.json) (source: `src/data/references/ui-pattern-atlas.json`)
- **Typed Query Helpers**: `src/data/references/ui-pattern-atlas.ts` (`findUiPatterns`, `getUiPatternsByGroup`, `getUiPatternsByCategory`, `getUiPatternBySlug`)

### 1. Quick CLI Lookup

```bash
node -e '
import("node:fs").then((fs) => {
  const data = JSON.parse(fs.readFileSync("src/data/references/ui-pattern-atlas.json", "utf8"));
  const hits = data.items.filter((i) =>
    (i.slug + i.title.en + i.summary.en).toLowerCase().includes("dialog")
  );
  console.table(hits.map((h) => ({ slug: h.slug, en: h.title.en, ko: h.title.ko, url: h.url.en })));
});
'
```

### 2. Querying from TypeScript

```ts
import {
  UI_PATTERN_ATLAS,
  findUiPatterns,
  getUiPatternsByCategory,
} from "./src/data/references/ui-pattern-atlas";

const aiScreens = getUiPatternsByCategory("ai-screens");
const checkboxRefs = findUiPatterns("checkbox");

console.log({
  capturedAt: UI_PATTERN_ATLAS.meta.capturedAt,
  total: UI_PATTERN_ATLAS.meta.stats.totalItems,
  aiScreens: aiScreens.length,
  checkboxMatches: checkboxRefs.map((x) => x.url.en),
});
```

### 3. Snapshot Integrity Verification

After refreshing the catalog snapshot, run this check to verify required collections and zero missing bilingual titles or summaries:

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

## Recommended Team Workflows

- **Design Specs & Component Selection**: Use `/en/compare/*` and the `When to use / When not to use` criteria to resolve debates like modal vs. drawer vs. popover quickly.
- **Accessibility PR Reviews**: Reuse the `Accessibility` checklists (native `<dialog>`, `aria-labelledby`, `Esc` dismissal, focus restoration) when reviewing interactive frontend components.
- **Dark Pattern Audits**: Cross-check onboarding, pricing, and cancellation flows against the documented dark patterns before shipping.
