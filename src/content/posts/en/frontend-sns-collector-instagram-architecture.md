---
title: "sns-collector: Collecting Instagram Data via Chrome Extension 2-World Isolation"
description: "How sns-collector passively captures Instagram page responses with Chrome Extension 2-world isolation and stores structured records in local PostgreSQL."
role: "frontend"
lang: "en"
postSlug: "sns-collector-instagram-data-collection-architecture"
translationKey: "sns-collector-instagram-collection-guide"
publishedAt: 2026-12-01T09:45:00Z
tags:
  - sns-collector
  - instagram
  - chrome-extension
  - postgresql
  - architecture
sources:
  - https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
  - https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage
  - https://www.postgresql.org/docs/current/datatype-json.html
  - https://help.instagram.com/581066165581870
---

## Core Principle: Observe Only What the Page Already Fetched

Instead of running headless scrapers or firing synthetic API calls, `sns-collector` is a Manifest V3 Chrome Extension paired with a localhost storage server that **passively observes the GraphQL and REST responses already fetched by the Instagram pages you open**, then stores structured records in local PostgreSQL.

```text
Instagram Page (GraphQL & REST responses fetched naturally by the page)
  ├─▶ MAIN world (instagram-hook.js)      : Copies allowlisted responses via postMessage
  ├─▶ ISOLATED world (instagram-bridge.js): Verifies login state, visibility & route rules
  ├─▶ Extension Service Worker (Inbox)    : Buffers records; auto or manual DB sync
  └─▶ localhost:4400 Server (127.0.0.1)   : Validates schema & upserts into PostgreSQL 17
```

> **Terms Notice**: [Instagram's Terms of Use](https://help.instagram.com/581066165581870) prohibit unauthorized automated data collection. Even though `sns-collector` never issues new page requests, wrapping page request functions is detectable—disable the extension and refresh open Instagram tabs when not in use.

## 1. Two-World Isolation (`MAIN` vs `ISOLATED`)

Separating page observation from local API credentials is essential in Manifest V3:

### MAIN World (`instagram-hook.js`, `document_start`)
- Wraps `XMLHttpRequest` and `fetch` in read-only fashion without creating or mutating requests.
- Filters strictly by an **allowlist** of GraphQL friendly names (`fb_api_req_friendly_name`) and GET REST routes (`/api/v1/media/{id}/info/`, `/comments/`, `/child_comments/`).
- **Hard private-route block**: ignores all traffic while on `/direct/` (DMs) or `/stories/`, drops cross-origin calls, and caps payload size at `8 MiB`.

```js
const PRIVATE_PAGE = /^\/(?:direct|stories)(?:\/|$)/;
const REST_ROUTES = [
  ["rest:media_info", /^\/api\/v1\/media\/(\d+)\/info\/$/],
  ["rest:media_comments", /^\/api\/v1\/media\/(\d+)\/comments\/$/],
  ["rest:media_child_comments", /^\/api\/v1\/media\/(\d+)\/comments\/(\d+)\/child_comments\/$/],
];

if (PRIVATE_PAGE.test(location.pathname)) return null;
// Forward only allowlisted captures via window.postMessage(payload, location.origin)
```

### ISOLATED World (`instagram-bridge.js`)
- Treats every `postMessage` payload from the page as untrusted input.
- **Login verification & viewer stripping**: captures only on documents with verified logged-in markers and strips viewer-account identifiers.
- **SPA race-condition handling**: tracks `navigation.currententrychange` and request-time `shortcode` so preloaded reels or fast navigation never misattribute data. On the home timeline, only cards actually rendered in the DOM (matched by permalink) are forwarded, filtering out ads and unseen prefetches.
- **Zero-extra-request profile images**: converts already-loaded profile `<img>` elements via `<canvas>` into `<= 128×128` WebP (`<= 32 KiB`) without making extra CDN requests.

## 2. Capture Scope by Page Surface

| Surface | Captured Data | Notes |
|---|---|---|
| **Home (`/`)** | Visible posts and reels (caption, author, media, engagement counts) | Ads excluded |
| **Profile (`/{user}/`)** | Bio, follower/following/post counts, pinned bio links, highlights, timeline posts | Profile photo stored as WebP `bytea` |
| **Profile Reels (`/{user}/reels/`)** | Play counts, likes/comments, pinned state, cover & video candidates | Enriched when opened in detail/feed |
| **Reels Feed (`/reels/`)** | Author, caption, timestamp, engagement, media & audio metadata | Prefetched reels captured only when viewed |
| **Post Detail (`/p/{code}/`)** | Caption, multi-resolution media/DASH metadata, comments & child replies | Replies linked via `parent_id` |

**Explicitly excluded**: DMs (`/direct/`), Stories (`/stories/`), home feed ads, liker lists, follower lists, and tagged posts.

> When a post hides its like count, Instagram returns `3`; the parser normalizes this to `likesHidden: true, likeCount: null`.

## 3. PostgreSQL Schema & Idempotent Merging

Records are persisted to `profiles`, `posts` (including reels), `comments`, and `profile_images` on PostgreSQL 17:

- **Composite primary keys**: `(platform, platform_id)` across all core tables so revisiting the same post across surfaces merges newly available fields instead of duplicating rows.
- **Typed columns + per-surface `jsonb` buckets**: common query fields (`timestamptz`, text, counters) live in columns while surface-specific payloads live in dedicated `jsonb` columns (`home_feed_content`, `timeline_content`, `profile_reels_content`, `detail_content`, `rest_content`, `grid_content`, `feed_content`).
- **Explicit `null_fields`**: tracks keys that were explicitly `null` separately from keys absent in a partial response.
- **Deduplicated profile photos**: `profile_images.image_bytes` (`bytea`) uses SHA-256 hashing and ordering guards so stale images never overwrite newer ones.

## 4. Localhost Security & Measured-Schema Contract Tests

- Both the storage server (`127.0.0.1:4400`) and PostgreSQL (`127.0.0.1:5432`) bind exclusively to loopback.
- The server verifies `Host`, rejects browser web `Origin` headers, requires a `Bearer` token stored only in extension storage (unreadable by content scripts), and re-validates every payload.
- **Measured-schema contract tests** (`test/fixtures/instagram-measured-schema.json`) store verified field paths (without user values) so tests fail immediately if a parser references unverified paths.

## Running & Verifying

```bash
npm install
npm run setup
npm run db:up
npm start

npm test                  # Unit + measured-schema contract checks
npm run test:integration  # PostgreSQL API & migration verification
npm run test:e2e          # Headless Chromium + mock Instagram + PostgreSQL
```
