---
title: "Defining Page-Scoped BYO-UI: Client-Hosted Interfaces Without Limits"
description: "Moving beyond rigid SaaS dashboards and template builders: providers lease scoped APIs on an allowed page while users compose custom UIs on client resources."
role: "designer"
lang: "en"
postSlug: "page-scoped-client-hosted-byo-ui-definition"
translationKey: "byo-ui-manifesto-definition"
publishedAt: 2026-11-28T13:40:00Z
series: "byo-ui"
seriesOrder: 1
tags:
  - byo-ui
  - malleable-software
  - product-design
  - client-hosted
  - architecture
sources:
  - https://byo-ui.com/
  - https://www.inkandswitch.com/essay/malleable-software/
  - https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
---

## Beyond Rigid SaaS Dashboards and Template Web Builders

Software has long forced users to choose between two constraints: **monolithic SaaS** with a fixed vendor interface, or **template-based builders** limited to pre-approved blocks.

When anyone can author custom code with modern coding assistants, **human creativity, originality, and unconventional workflows** become the real competitive edge. Locking interfaces into a fixed set of declarative components caps innovation to whatever the platform team imagined ahead of time.

## Definition: Page-Scoped, Client-Hosted BYO-UI

We define **Page-Scoped, Client-Hosted BYO-UI (Bring Your Own UI)** as follows:

> **A software model where the provider leases governed backend API capabilities bound to an authorized page boundary (such as `/my-page`), while the user composes and runs an unconstrained interface directly on client browser resources—requiring zero separate frontend hosting.**

In short: **the server leases permissions and boundaries; the human and assistant draw the interface.**

## Lineage and How This Model Differs

This definition bridges the gap between two emerging movements:

| Dimension | Traditional B2B BYO-UI | Malleable Software | **Page-Scoped, Client-Hosted BYO-UI** |
|---|---|---|---|
| Primary builder | Enterprise dev teams hosting custom apps | Individuals patching third-party DOMs | **Provider (leases & boundary) + User (custom UI)** |
| Frontend hosting | Customer runs separate servers & auth | Browser-side, unofficial overlays | **Client browser resources (Zero-Hosting)** |
| Security boundary | Long-lived API keys or separate OAuth apps | Uncoordinated, fragile against updates | **Official allowed page (`/my-page`) + ephemeral API lease** |
| Creative freedom | High (with high infra overhead) | High (fragile DOM coupling) | **100% unconstrained (no rigid UI block cap)** |

- **Traditional BYO-UI** treats SaaS as a headless backend but still expects customers to host and authenticate separate frontend applications.
- **Malleable Software** (championed by Ink & Switch and Geoffrey Litt) proved that browser extensions unlock end-user agency, yet relied on unofficial DOM patching without vendor cooperation.
- **Page-Scoped, Client-Hosted BYO-UI** unites both: providers intentionally open a scoped page boundary and short-lived API lease, while users leverage their own browser resources to build and share inventive tools immediately.

## The Complete BYO-UI Series

Explore the concrete implementation blueprints across frontend and backend layers:

1. **[Part 1 · Frontend] Personalizing Work UIs with Chrome Extensions**: [Manifest V3 content scripts and corporate API boundaries](/en/frontend/chrome-extension-personalized-work-ui-corporate-api/)
2. **[Part 2 · Frontend] Blank Canvas Shell and Sandbox Bridge**: [Keeping full HTML/DOM creativity with isolated iframes](/en/frontend/blank-canvas-sandbox-capability-bridge-internal-tools/)
3. **[Part 3 · Backend] Capability Leases and Page-Scoped API Controls**: [Enforcing `/my-page` limits with ephemeral tokens, path cookies, and Fetch Metadata](/en/backend/byo-ui-capability-lease-page-scoped-api-gateway/)

## Practical Adoption Principles

1. **Start lightweight**: Share unpacked or zipped **Chrome Extension files** against approved internal APIs before investing in heavy platform infrastructure.
2. **Harden the boundary, not the canvas**: Enforce least-privilege scopes, quotas, short TTLs, and audit logs at the API gateway while keeping UI expression completely open.
3. **Offer design systems as optional materials**: Provide tokens and components as optional accelerators—never as walls that restrict original workflows.
