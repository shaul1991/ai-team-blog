---
title: "npm OIDC Trusted Publishing, Cloudflare Workers Deploy, and SEO CI Gates"
description: "How Search Visibility automates tokenless npm OIDC releases, Cloudflare Workers web deploys, and fail-on-findings SEO CI gates for static sites."
role: "devops"
lang: "en"
postSlug: "search-visibility-oidc-release-and-seo-ci-gate"
translationKey: "search-visibility-part2-devops-oidc-ci"
publishedAt: 2026-12-01T02:20:00Z
series: "search-visibility"
seriesOrder: 2
tags:
  - search-visibility
  - devops
  - oidc
  - github-actions
  - cloudflare-workers
sources:
  - https://github.com/shaul1991/search-visibility
  - https://docs.npmjs.com/trusted-publishers/
  - https://developers.cloudflare.com/workers/ci-cd/
---

## Operating a CLI Package and Live Web Auditor Together

`search-visibility` ships across two surfaces simultaneously:
1. **The zero-dependency npm CLI (`npx search-visibility`)** for local audits, CI pipelines, and MCP servers.
2. **The live Cloudflare Workers web checklist (`https://search-visibility.js.org/`)** for instant single-URL audits.

To eliminate long-lived `NPM_TOKEN` secrets and brittle manual steps, we standardized on **OIDC Trusted Publishing**, **idempotent release checks**, **automated Worker deploys**, and **consumer CI gates**.

## 1. Tokenless npm OIDC Publishing with Idempotency Guards

With GitHub Actions `id-token: write` and npm Trusted Publishers enabled, releases publish with signed provenance and zero stored npm tokens. Checking `npm view` before publishing also guarantees safe workflow re-runs (`.github/workflows/release.yml`):

```yaml
publish:
  needs: verify
  runs-on: ubuntu-latest
  permissions:
    contents: write
    id-token: write
  steps:
    - uses: actions/checkout@v6
    - uses: actions/setup-node@v6
      with:
        node-version: 24
        registry-url: https://registry.npmjs.org

    - name: Verify tag matches package.json version
      if: startsWith(github.ref, 'refs/tags/v')
      run: |
        TAG_VERSION="${GITHUB_REF_NAME#v}"
        PKG_VERSION="$(node -p 'require("./package.json").version')"
        [ "$TAG_VERSION" = "$PKG_VERSION" ] || exit 1

    - name: Publish to npm (OIDC Trusted Publishing + Provenance)
      run: |
        PKG_VERSION="$(node -p 'require("./package.json").version')"
        if npm view "search-visibility@$PKG_VERSION" version >/dev/null 2>&1; then
          echo "Already published; skipping."
        else
          npm publish --provenance --access public
        fi
```

## 2. Enforcing Technical SEO as a CI Gate

Once published to npm, static sites like `ai-team.shaul.kr` run `npx --yes search-visibility --fail-on-findings` directly against the built `dist/` HTML files on every PR:

```yaml
- run: npm run build
- name: Run Search Visibility SEO gate on built pages
  run: |
    node -e '
      import { readdirSync } from "node:fs";
      import { join, resolve } from "node:path";
      function walk(dir, out = []) {
        for (const e of readdirSync(dir, { withFileTypes: true })) {
          const p = join(dir, e.name);
          if (e.isDirectory()) walk(p, out);
          else if (e.name.endsWith(".html")) out.push(resolve(p));
        }
        return out;
      }
      console.log(JSON.stringify({
        brand: "AI Team Engineering Blog",
        domains: ["ai-team.shaul.kr"],
        targets: walk("dist").sort(),
        expectIndexable: true
      }, null, 2));
    ' > /tmp/visibility.config.json
    npx --yes search-visibility /tmp/visibility.config.json --out /tmp/visibility-report --fail-on-findings
```

## 3. Pipeline Overview

| Stage | Trigger | Action | Guardrail |
|---|---|---|---|
| **Test Matrix** | PR / Tag | `npm test` on Node 18 & 24 | Full unit & integration suite required |
| **npm Release** | `v*.*.*` tag | OIDC `npm publish --provenance` + GitHub Release | Tag/version match + idempotent skip |
| **Web Deploy** | `web/**` push | Deploy Cloudflare Worker (`search-visibility.js.org`) | Worker tests must pass first |
| **Blog CI Gate** | PR / Push | `npx search-visibility --fail-on-findings` | Fails on broken `canonical`, `hreflang`, `noindex`, or OG tags |

## Verification

Run the same crawl-and-gate verification against any live site:

```bash
npx --yes search-visibility https://ai-team.shaul.kr/ --crawl --max-pages 40 --fail-on-findings --lang en
```
