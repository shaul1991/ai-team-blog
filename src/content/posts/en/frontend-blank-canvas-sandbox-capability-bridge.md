---
title: "Unconstrained Internal Tools: Blank Canvas Shell and Sandbox Bridge"
description: "Keep full HTML and DOM creativity without rigid UI blocks by evolving from shared Chrome Extension files to isolated iframe sandboxes and postMessage API bridges."
role: "frontend"
lang: "en"
postSlug: "blank-canvas-sandbox-capability-bridge-internal-tools"
translationKey: "frontend-blank-canvas-sandbox"
publishedAt: 2026-11-28T13:25:00Z
series: "byo-ui"
seriesOrder: 3
tags:
  - frontend
  - sandbox-iframe
  - postmessage
  - internal-tools
  - security
sources:
  - https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe
  - https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage
  - https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP
---

## Beyond Patching Existing Pages: Full Creative Freedom on a Blank Canvas

In [Part 1 on Chrome Extensions and Corporate APIs](/en/frontend/chrome-extension-personalized-work-ui-corporate-api/), we explored customizing existing work portals with Manifest V3 content scripts. Once teams start building personal tools, two deeper questions quickly appear:

1. Instead of patching fragile third-party DOMs, what if the company provides a **dedicated blank canvas shell**?
2. When sharing a custom tool with teammates, how do we avoid **rigid pre-defined JSON UI blocks** that cap human creativity and originality?

The answer is to keep **UI expression 100% unconstrained** while enforcing security strictly at the **API boundary**.

## Why Rigid UI Blocks Are Not Enough

Declarative component schemas (`Input`, `Table`, `Card`) prevent XSS, but they limit every internal tool to layouts the platform team anticipated in advance. Spatial boards, keyboard-first triage workflows, and bespoke visualizations require unrestricted HTML, CSS, Canvas, and JavaScript.

Running arbitrary user scripts directly on your corporate SSO domain would create stored XSS risks. A practical two-stage path solves both problems:

- **Stage 1 (Start today)**: Share **Chrome Extension folders or ZIP files** within the team while routing company data through approved backend APIs.
- **Stage 2 (Scale to one-link sharing)**: Host arbitrary HTML/JS bundles inside an **isolated sandbox `iframe`** on a cookie-free origin, and broker corporate API calls through a parent-shell **`postMessage` capability bridge**.

## Step 1: Parent Shell Capability Bridge (Corporate SSO Origin)

The parent shell (`https://canvas.example.internal`) owns the corporate SSO session and acts as the sole gatekeeper for approved backend endpoints.

```js
// parent-shell.js (https://canvas.example.internal)
const SANDBOX_ORIGIN = "https://sandbox.canvas-usercontent.internal";
const ALLOWED_ENDPOINTS = new Map([
  ["inventory.get", (p) => `/api/v1/orders/${encodeURIComponent(p.orderId)}/inventory`],
]);

window.addEventListener("message", async (event) => {
  if (event.origin !== SANDBOX_ORIGIN) return;
  const { requestId, action, params } = event.data ?? {};
  const buildPath = ALLOWED_ENDPOINTS.get(action);
  if (!requestId || !buildPath) {
    event.source?.postMessage({ requestId, ok: false, error: "Action not allowed" }, SANDBOX_ORIGIN);
    return;
  }

  try {
    const res = await fetch(buildPath(params ?? {}), { credentials: "same-origin" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    event.source?.postMessage({ requestId, ok: true, data }, SANDBOX_ORIGIN);
  } catch (err) {
    event.source?.postMessage({ requestId, ok: false, error: err.message }, SANDBOX_ORIGIN);
  }
});
```

## Step 2: Mount Unrestricted UI Inside an Isolated `iframe`

Serve user-authored bundles from a separate cookie-free domain with `sandbox="allow-scripts"`. The bundle can render any DOM structure, Canvas, or WebGL experience without ever touching corporate session cookies.

```html
<iframe
  id="custom-workspace"
  src="https://sandbox.canvas-usercontent.internal/apps/ops-board/"
  sandbox="allow-scripts"
  referrerpolicy="no-referrer"
  title="Personalized workspace canvas"
></iframe>
```

Inside the sandbox, the app requests company data strictly through `postMessage`:

```js
// sandbox-app.js (isolated origin)
const PARENT_ORIGIN = "https://canvas.example.internal";

export function callCompanyApi(action, params) {
  return new Promise((resolve, reject) => {
    const requestId = crypto.randomUUID();
    const onReply = (event) => {
      if (event.origin !== PARENT_ORIGIN || event.data?.requestId !== requestId) return;
      window.removeEventListener("message", onReply);
      if (event.data.ok) resolve(event.data.data);
      else reject(new Error(event.data.error));
    };
    window.addEventListener("message", onReply);
    window.parent.postMessage({ requestId, action, params }, PARENT_ORIGIN);
  });
}
```

## Practical Rollout Checklist

1. **Validate demand first**: Begin with **shared Chrome Extension files** to discover which workflows and backend APIs teams actually use before building a sandbox platform.
2. **Verify exact origins**: Never use `"*"` as the target origin in `postMessage`; always validate `event.origin` on both ends.
3. **Require first-run consent**: Prompt teammates once when opening a shared tool to approve which API scopes it may invoke under their SSO identity.
4. **Lock down egress with CSP**: Apply `connect-src 'none'` on the sandbox origin so corporate API responses cannot be exfiltrated to external hosts.
