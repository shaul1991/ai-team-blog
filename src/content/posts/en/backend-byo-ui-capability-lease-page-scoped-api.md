---
title: "Backend for BYO-UI: Capability Leases and Page-Scoped API Controls"
description: "How backends can lease scoped API permissions tied to a single allowed page like /my-page using ephemeral tokens, path-scoped cookies, and Fetch Metadata checks."
role: "backend"
lang: "en"
postSlug: "byo-ui-capability-lease-page-scoped-api-gateway"
translationKey: "backend-byo-ui-page-scoped-api"
publishedAt: 2026-11-28T13:30:00Z
series: "byo-ui"
seriesOrder: 4
tags:
  - backend
  - api-gateway
  - byo-ui
  - fetch-metadata
  - security
sources:
  - https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies
  - https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Sec-Fetch-Site
  - https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy
---

## Headless SaaS Meets BYO-UI: Leasing Capabilities Instead of Shipping Fixed UIs

In [Frontend Part 1](/en/frontend/chrome-extension-personalized-work-ui-corporate-api/) and [Part 2](/en/frontend/blank-canvas-sandbox-capability-bridge-internal-tools/), we explored how users can assemble custom interfaces with AI. For that model to work reliably in production, the backend must shift from serving a monolithic UI to **leasing time-bound, scope-limited API capabilities** bound to an authorized page boundary such as `/my-page`.

## Can You Restrict an API So It Only Works from `/my-page`?

In browsers, cross-site calls and accidental or malicious calls from other routes like `/other-page` can be blocked reliably by combining **three layers** instead of trusting `Referer` alone:

1. **Page-scoped ephemeral token**: Issue a short-lived signed token (5–10 minutes) only when rendering `/my-page`.
2. **Path-scoped cookie under `/my-page/api/*`**: Scope both the API routes and the `HttpOnly; Secure; SameSite=Strict` cookie to `Path=/my-page`.
3. **Fetch Metadata and Referer checks**: Require `Sec-Fetch-Site: same-origin` and verify the `Referer` prefix with `Referrer-Policy: same-origin`.

## Step 1: Issue the Page Lease Token and Path-Scoped Cookie

Only the `/my-page` route handler mints the signed lease token and sets the path-restricted cookie.

```js
import { createHmac } from "node:crypto";

export function issuePageLease({ userId, allowedPath, secret, ttlSec = 300 }) {
  const payload = {
    sub: userId,
    path: allowedPath,
    exp: Math.floor(Date.now() / 1000) + ttlSec,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function setMyPageHeaders(res, sessionId) {
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader(
    "Set-Cookie",
    `mypage_lease=${sessionId}; Path=/my-page; HttpOnly; Secure; SameSite=Strict; Max-Age=300`
  );
}
```

## Step 2: Enforce the `/my-page/api/*` Gateway Guard

Reject requests from foreign origins or non-`/my-page` routes before any business logic executes.

```js
import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyMyPageApi(req, secret, expectedOrigin) {
  if (req.headers["sec-fetch-site"] !== "same-origin") {
    throw new Error("cross-origin request blocked");
  }
  const referer = req.headers.referer || "";
  if (!referer.startsWith(`${expectedOrigin}/my-page`)) {
    throw new Error("request must originate from /my-page");
  }

  const token = req.headers["x-page-lease"] || "";
  const [body, sig] = String(token).split(".");
  if (!body || !sig) throw new Error("missing page lease token");

  const expectedSig = createHmac("sha256", secret).update(body).digest("base64url");
  if (sig.length !== expectedSig.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
    throw new Error("invalid page lease signature");
  }

  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  if (payload.path !== "/my-page" || payload.exp < Math.floor(Date.now() / 1000)) {
    throw new Error("expired or wrong page lease");
  }
  return payload;
}
```

## Honest Security Limits and Server-Side Enforcement

These three layers effectively block external origins, cross-page XSS, and misconfigured extensions attached to unrelated routes. However, no web mechanism can physically stop an already-authenticated user from copying their own short-lived token out of DevTools and replaying it with `curl`.

A complete BYO-UI backend therefore pairs page-scoped guards with strict server-side controls:

- **Least-privilege capability scopes**: Restrict each lease to explicit read or write endpoints.
- **Quotas and rate limits**: Cap per-user and per-lease request rates at the gateway.
- **Short TTL and instant revocation**: Expire leases quickly and revoke them server-side on anomaly.
- **Full audit trail**: Log user identity, leased scope, target resource, and timestamp for every call.
