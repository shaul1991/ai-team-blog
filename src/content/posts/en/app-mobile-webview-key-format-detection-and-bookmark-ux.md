---
title: "One-Tap API Key Sync in Mobile WebView: Format-Based Detection & Bookmark UX"
description: "Why detecting API key inputs by value format beats fragile DOM label selectors in mobile WebViews, plus clean modal editing UX for custom bookmarks."
role: "app"
lang: "en"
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

## Removing Copy-Paste Friction on Mobile

Asking mobile users to open an external portal, copy two long API credentials (`Access Key` and `Secret Key`), and switch back and forth into app settings causes massive drop-off. A **one-tap sync button** layered over the in-app WebView solves the friction—provided the extraction logic doesn't break every time the external portal tweaks its markup.

## 1. Format-Based Key Detection Over Fragile Label Selectors

Relying on adjacent label text (`"Access Key"`) or CSS class names breaks whenever the portal localizes copy or refactors wrapper `<div>` elements. Matching the **credential format itself** is dramatically more resilient:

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

| Dimension | Label / CSS Selector | Format-Based Detection |
|---|---|---|
| **Copy & Locale Changes** | Breaks immediately | Immune to label text changes |
| **DOM Refactors** | Fragile to wrapper changes | Scans flat `<input>` values only |
| **False Positives** | Ambiguous label matches | Strict UUID / 40-hex validation |

> For security, sync runs **only on explicit user tap** and only on an allowlisted official key-management hostname.

## 2. Dedicated Edit-Mode Modal for Custom Bookmarks

Separating browse mode from edit mode prevents accidental navigation while managing shortcuts:
- **Browse mode**: tapping a bookmark navigates the WebView immediately.
- **Edit mode**: tapping a bookmark opens a dedicated **edit modal** (title, URL, delete) with clear Save/Cancel actions that behave cleanly alongside mobile soft keyboards.

## Verification

1. Unit-test `detectApiKeysFromInputs` against HTML fixtures with stripped or localized labels.
2. Verify the sync trigger stays disabled and bridge messages are rejected on non-allowlisted origins.
