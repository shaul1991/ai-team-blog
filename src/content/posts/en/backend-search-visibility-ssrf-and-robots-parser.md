---
title: "SSRF Defense and RFC 9309 robots.txt Evaluation for a Public URL Audit API"
description: "How Search Visibility protects its Cloudflare Workers audit endpoint from SSRF and response bombs while evaluating 16 crawlers with RFC 9309 longest-match rules."
role: "backend"
lang: "en"
postSlug: "search-visibility-ssrf-and-robots-parser"
translationKey: "search-visibility-part1-ssrf-robots"
publishedAt: 2026-12-01T02:10:00Z
series: "search-visibility"
seriesOrder: 1
tags:
  - search-visibility
  - ssrf
  - security
  - robots-txt
  - cloudflare-workers
sources:
  - https://github.com/shaul1991/search-visibility
  - https://www.rfc-editor.org/rfc/rfc9309.html
  - https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html
---

## Why Public URL Auditors Must Treat Every Input as Hostile

Any web service that accepts a user-supplied URL and fetches HTML, `robots.txt`, and `llms.txt` on the user's behalf—such as `search-visibility.js.org`—faces two immediate backend hazards: **SSRF (Server-Side Request Forgery)** and **unbounded response streams**.

Without strict validation, an attacker can probe cloud metadata endpoints (`169.254.169.254`, `metadata.google.internal`), slip past naive regexes with IPv4-mapped IPv6 addresses (`[::ffff:127.0.0.1]`), bounce through a public 302 redirect into a private host, or exhaust Worker memory with a multi-gigabyte chunked stream.

## 1. Defense-in-Depth URL Validation on Every Redirect Hop

In `web/audit.mjs`, `validatePublicUrl` runs on the initial URL **and on every redirect hop** (capped at 5 hops):

```js
function isPrivateIpv4(host) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return false;
  const parts = m.slice(1).map(Number);
  if (parts.some((n) => n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;             // Link-local / Cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;    // RFC 1918
  if (a === 192 && b === 168) return true;             // RFC 1918
  if (a === 100 && b >= 64 && b <= 127) return true;   // CGNAT (RFC 6598)
  return a >= 224;                                     // Multicast / Reserved
}

function isPrivateIpv6(rawHost) {
  const host = rawHost.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host.includes(":")) return false;
  if (host === "::" || host === "::1") return true;
  if (host.startsWith("fc") || host.startsWith("fd")) return true; // ULA
  if (/^fe[89ab]/.test(host)) return true;                         // Link-local
  if (host.startsWith("::ffff:") && isPrivateIpv4(host.slice(7))) return true;
  return false;
}
```

Beyond IP ranges, `validatePublicUrl` rejects non-HTTP(S) schemes, embedded URL credentials (`user:pass@host`), single-label hosts without a dot, and reserved internal suffixes (`.localhost`, `.local`, `.internal`).

## 2. Streaming Byte Caps with `readTextLimited`

Calling `response.text()` blindly trusts upstream servers not to send gigabytes of data. Reading from `response.body.getReader()` lets us enforce strict caps (2 MB for HTML, 512 KB for `robots.txt` and `llms.txt`) and immediately cancel the stream once exceeded:

```js
async function readTextLimited(response, maxBytes) {
  if (!response.body) return { text: "", bytes: 0, truncated: false };
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  let truncated = false;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        const keep = value.byteLength - (total - maxBytes);
        if (keep > 0) chunks.push(value.subarray(0, keep));
        total = maxBytes;
        truncated = true;
        await reader.cancel().catch(() => {});
        break;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { text: new TextDecoder().decode(combined), bytes: total, truncated };
}
```

## 3. RFC 9309 Longest-Match Evaluation Across 16 Crawlers

Modern `robots.txt` policies separate **search and citation crawlers** from **model training crawlers**:

| Role | Representative User-Agents | Typical Policy |
|---|---|---|
| **Web Search** | `Googlebot`, `Yeti`, `Daum`, `Bingbot` | Allow public pages (`Allow: /`) |
| **AI Search & Citation** | `OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot` | Allow if you want AI answer citations |
| **AI Training / Grounding** | `Google-Extended`, `GPTBot`, `ClaudeBot` | Choose based on content licensing policy |
| **Social / Messenger Unfurl** | `Slackbot-LinkExpanding`, `Discordbot`, `TelegramBot`, `facebookexternalhit`, `Twitterbot`, `LinkedInBot` | Allow so shared link cards render cleanly |

The evaluator follows **RFC 9309**:
1. A specific `User-agent` group overrides `*` completely rather than inheriting from it.
2. Repeated groups for the same user-agent merge their rules.
3. The **longest matching path rule** wins; on equal length, `Allow` wins over `Disallow`.

## Verification

Run the SSRF and RFC 9309 test suites directly in the `search-visibility` repository:

```bash
node --test tests/web-audit.test.mjs tests/robots-rfc9309.test.mjs
```
