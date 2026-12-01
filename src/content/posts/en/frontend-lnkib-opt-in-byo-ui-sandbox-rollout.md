---
title: "Rolling Out an Opt-In BYO-UI Sandbox Inside an Existing Link-in-Bio Product"
description: "How to introduce an isolated BYO-UI sandbox alongside a template-first Link-in-Bio editor using allowlisted rollouts and reversible presentation layers."
role: "frontend"
lang: "en"
postSlug: "lnkib-opt-in-byo-ui-sandbox-rollout"
translationKey: "lnkib-part4-opt-in-byo-ui-sandbox"
publishedAt: 2026-12-01T03:20:00Z
series: "lnkib"
seriesOrder: 4
tags:
  - lnkib
  - byo-ui
  - sandbox
  - feature-flag
  - frontend
sources:
  - https://developer.mozilla.org/en-US/docs/Web/HTML/Element/iframe#sandbox
  - https://lnkib.com/
---

## Adding Freeform BYO-UI Without Breaking Template Users

Most Link-in-Bio users want a fast, reliable **template editor**, while power users building with AI coding tools want full creative freedom (**BYO-UI**). Replacing the editor wholesale hurts onboarding simplicity and introduces XSS risk if custom markup shares an origin with authenticated cookies.

## 1. Template Default + Allowlisted Opt-In Sandbox

`lnkib` keeps **Template mode** as the default and gates BYO-UI behind an explicit allowlist and an isolated sandbox:

```ts
export type BioRenderMode = "template" | "byo-ui";

export function canEnableByoUi(
  userEmail: string | null | undefined,
  allowedEmailsEnv: string | undefined,
): boolean {
  if (!userEmail || !allowedEmailsEnv) return false;
  const allowlist = new Set(
    allowedEmailsEnv
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
  return allowlist.has(userEmail.trim().toLowerCase());
}
```

| Rollout Phase | Scope | Guardrail |
|---|---|---|
| **1. Allowlisted Beta** | Accounts listed in `BIO_BYO_UI_ALLOWED_EMAILS` | Enforced on both UI toggle and backend save API |
| **2. Sandboxed Execution** | `<iframe sandbox="allow-scripts">` | Omits `allow-same-origin` to isolate cookies and storage |
| **3. Instant Rollback** | Switch back to `template` at any time | Structured profile & link data remains untouched |

## 2. Keeping Structured Data Separate from Custom Presentation

Storing custom BYO-UI bundles as a separate presentation layer—rather than replacing structured link and profile records—ensures users can toggle back to templates with zero data loss.

> For the deeper architecture behind page-scoped sandboxes and capability bridges, see the [Page-Scoped BYO-UI series](/en/series/byo-ui/).

## Verification Checklist

1. Confirm non-allowlisted accounts neither see the BYO-UI toggle nor can save BYO-UI payloads via direct API calls (`403`).
2. Verify scripts inside the sandbox cannot read `window.parent.document` or session cookies.
3. Verify switching `byo-ui` → `template` preserves all links and tracking short URLs intact.
