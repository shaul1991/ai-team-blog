---
title: "UI Pattern Atlas: An Open-Source UI Pattern Dictionary with 523 Live Demos"
description: "An introduction to UI Pattern Atlas—523 interactive UI patterns, UX laws, and side-by-side comparisons with React/Tailwind code—plus a structured JSON reference."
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

[**UI Pattern Atlas**](https://ui-pattern-atlas.pages.dev/en/) is an open-source, bilingual (Korean and English) **UI pattern dictionary** built for product designers and frontend engineers. Hosted statically on Cloudflare Pages and maintained on [GitHub (`ydj515/ui-pattern-atlas`)](https://github.com/ydj515/ui-pattern-atlas), it goes beyond a static screenshot gallery by pairing **every single one of its 523 entries across 40 topics** with an interactive live demo.

### Five Reasons It Works Well as a Daily Engineering Reference

1. **Interactive Demos + Copy-Ready Code**: Each pattern page provides a working preview alongside clean `React · TypeScript · Tailwind CSS` code ready to copy into a project.
2. **Structured Decision Criteria**: Every pattern consistently documents **When to use**, **When not to use**, **Alternatives**, and **Accessibility** (native semantics, ARIA relationships, keyboard shortcuts, and focus management).
3. **Aliases & Etymology**: Entries list common real-world aliases (for example, `Modal Dialog` lists modal, popup, confirm, dialog, alert dialog) and explain the origin of the term, helping design and engineering teams align on terminology.
4. **56 Side-by-Side UI Comparisons (`/en/compare/*`)**: Easily confused pairs such as `Switch / Checkbox` or `Radio Group / Checkbox` are demonstrated side by side in identical contexts so the selection rule is immediately obvious.
5. **LLM-Friendly Page Copy & `⌘K` Command Search**: Detail pages include a one-click page copy action that makes feeding pattern criteria into AI coding agents effortless, while `⌘K` search lets you filter by pattern name, visual shape, or concept.

## Catalog Taxonomy (5 Groups · 40 Categories · 523 Entries)

Entries span three route types—**UI patterns (`/patterns/*`, 362)**, **UX and design concepts (`/concepts/*`, 105)**, and **UI comparisons (`/compare/*`, 56)**—organized into five top-level groups:

| Group | Categories | Entries | Topics Covered |
|---|---:|---:|---|
| **Components** | 18 | 242 | Overlays (12), Cards and galleries (8), Layout (17), Data visualization (28), Transitions and motion (15), Text motion (10), Gestures (13), Navigation (21), Disclosure (8), Notifications and feedback (10), Loading (9), Indicators (11), Lists and tables (14), Special input (19), Selection controls (11), Text input (14), Buttons and states (9), Icon names (13) |
| **Screen patterns** | 13 | 133 | AI screens (17), Completion and rewards (9), Prices and discounts (10), Orders and payment (11), Booking (3), Reactions and sharing (21), Search and discovery (9), First run (14), Sign-up and sign-in (9), Settings and permissions (7), Empty states and errors (11), Risky actions and undo (7), Leaving and returning (5) |
| **UX psychology** | 6 | 54 | UX laws (18), Cognitive biases (8), Habit and motivation (5), Pricing psychology (4), Dark patterns (10), UX research (9) |
| **Design styles** | 2 | 38 | Design styles (11), Type styles (27) |
| **UI comparisons** | 1 | 56 | 56 side-by-side comparison guides for look-alike UI controls |

## Structured Reference Dataset for Future Lookup

To make all 523 entries easy to query during design reviews, component architecture decisions, or AI-assisted UI generation, we captured the complete bilingual catalog (group, category, Korean/English titles and summaries, route kind, and direct URLs) into a structured dataset in this repository:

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
  total: UI_PATTERN_ATLAS.meta.stats.totalItems, // 523
  aiScreens: aiScreens.length,                   // 17
  checkboxMatches: checkboxRefs.map((x) => x.url.en),
});
```

### 3. Dataset Integrity Verification

After refreshing the catalog snapshot, run this check to verify all 5 groups, 40 categories, 523 entries, and zero missing bilingual titles or summaries:

```bash
node -e '
import("node:fs").then((fs) => {
  const d = JSON.parse(fs.readFileSync("src/data/references/ui-pattern-atlas.json", "utf8"));
  const missing = d.items.filter((i) => !i.title.ko || !i.title.en || !i.summary.ko || !i.summary.en);
  if (d.groups.length !== 5 || d.categories.length !== 40 || d.items.length !== 523 || missing.length > 0) {
    throw new Error("Dataset integrity check failed");
  }
  console.log("OK:", d.meta.stats);
});
'
```

## Recommended Team Workflows

- **Design Specs & Component Selection**: Use `/en/compare/*` and the `When to use / When not to use` criteria to resolve debates like modal vs. drawer vs. popover quickly.
- **Accessibility PR Reviews**: Reuse the `Accessibility` checklists (native `<dialog>`, `aria-labelledby`, `Esc` dismissal, focus restoration) when reviewing interactive frontend components.
- **Dark Pattern Audits**: Cross-check onboarding, pricing, and cancellation flows against the 10 documented dark patterns before shipping.
