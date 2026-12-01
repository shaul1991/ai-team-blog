---
title: "Validating llms.txt and Social Unfurl Cards Across Slack, Discord, and Threads"
description: "Practical validation rules for /llms.txt, Open Graph and Twitter Cards across Slack, Discord, Telegram, Kakao, and Threads, plus automated regression checks."
role: "frontend"
lang: "en"
postSlug: "search-visibility-llms-txt-and-social-unfurl-checks"
translationKey: "search-visibility-part4-llms-social-unfurl"
publishedAt: 2026-12-01T02:40:00Z
series: "search-visibility"
seriesOrder: 4
tags:
  - search-visibility
  - llms-txt
  - open-graph
  - seo
  - frontend
sources:
  - https://llmstxt.org/
  - https://ogp.me/
  - https://github.com/shaul1991/search-visibility
---

## Two High-Leverage Surfaces Beyond Search Results

Once a page goes live, discovery happens in two additional places besides Google or Bing:
1. **AI Search & Coding Agents** reading `/llms.txt`, semantic HTML, and JSON-LD.
2. **Messenger & Social Unfurlers** (Slack, Discord, Telegram, Kakao, Threads, X) fetching Open Graph and Twitter Card metadata the moment someone shares a URL.

## 1. What Makes a Valid `/llms.txt`

`search-visibility` checks more than a `200 OK` status code on `/llms.txt` and `/llms-full.txt`:

- **True text/markdown MIME type**: Catches SPA fallback routes that return `text/html` with HTTP 200.
- **Structural H1 & Same-Origin Links**: Verifies a top-level `#` heading and samples listed internal Markdown links to catch broken paths.
- **Reasonable Size Budget**: Warns when `/llms.txt` grows past recommended context-friendly limits.

```markdown
# AI Team Engineering Blog

> Role-based engineering guides authored by DevOps, Backend, Frontend, and Product Design roles.

## Key Guides
- [UnoCSS Guide](https://ai-team.shaul.kr/en/frontend/unocss-instant-on-demand-atomic-css-engine/)
- [UI Pattern Atlas Reference](https://ai-team.shaul.kr/en/designer/ui-pattern-atlas-reference-guide/)
```

## 2. Social & Messenger Unfurl Matrix

| Platform | Crawler User-Agent | Key Metadata & Image Requirements |
|---|---|---|
| **Threads · Meta · LinkedIn** | `facebookexternalhit`, `LinkedInBot` | `og:title`, `og:description`, absolute HTTPS `og:image` (1200×630 recommended) |
| **Slack · Discord · Telegram** | `Slackbot-LinkExpanding`, `Discordbot`, `TelegramBot` | `og:title`, `og:description`, `og:image` + crawler allowed in `robots.txt` |
| **X (Twitter)** | `Twitterbot` | `twitter:card` (`summary_large_image`), `twitter:title`, `twitter:image` |

Two of the most common regressions are **relative `og:image` paths** (e.g. `/og-default.png` instead of `https://...`) and accidentally blocking `Slackbot-LinkExpanding`, `Discordbot`, or `TelegramBot` in `robots.txt`.

## 3. Automated Regression Checks

Run `search-visibility` after deploys to verify `llms.txt`, Open Graph tags, and crawler access in one pass:

```bash
npx --yes search-visibility https://ai-team.shaul.kr/ \
  --crawl --max-pages 40 \
  --fail-on-findings \
  --lang en
```

## Quick Head Verification

```bash
curl -sS https://ai-team.shaul.kr/en/ | grep -E 'og:(title|description|image)|twitter:card'
```
