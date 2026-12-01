---
title: "npm OIDC Trusted Publishing과 Cloudflare Workers·SEO CI 게이트 구축"
description: "장기 토큰 없는 npm OIDC 멱등 릴리즈, Cloudflare Workers 웹 자동 배포, 그리고 블로그 PR마다 SEO를 검증하는 CI 게이트 파이프라인을 정리합니다."
role: "devops"
lang: "ko"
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

## 오픈소스 CLI와 웹 체크리스트를 동시에 운영하는 릴리즈 과제

`search-visibility`는 두 가지 배포 표면을 함께 유지합니다.
1. **npm CLI 패키지 (`npx search-visibility`)**: 로컬·CI·MCP 서버에서 제로 의존성으로 실행
2. **웹 체크리스트 (`https://search-visibility.js.org/`)**: Cloudflare Workers에서 단일 URL을 10초 만에 감사

수동 배포와 장기 `NPM_TOKEN` 관리의 위험을 없애기 위해 **OIDC Trusted Publishing + 멱등 릴리즈 + 자동 웹 배포 + 소비자 CI 게이트**로 파이프라인을 표준화했습니다.

## 1. 토큰 없는 npm OIDC Trusted Publishing과 멱등성 가드

GitHub Actions의 `id-token: write` 권한과 npm Trusted Publishers를 연결하면, 저장소 시크릿에 `NPM_TOKEN`을 저장하지 않고도 단기 OIDC 토큰으로 `npm publish --provenance`를 실행할 수 있습니다.

특히 태그 푸시 재실행 시 이미 배포된 버전에서 실패하지 않도록 `npm view`와 `gh release view`로 **멱등성(Idempotency)**을 확보했습니다(`.github/workflows/release.yml`).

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

## 2. 정적 블로그 CI에 SEO · AI 가시성 게이트 연결하기

릴리즈된 `npx search-visibility`는 이제 이 블로그(`ai-team.shaul.kr`)의 CI 게이트로 바로 연결됩니다. 빌드 산출물(`dist/`)의 모든 HTML 파일을 스캔해 `FAIL`이 1건이라도 나오면 배포 전 단계에서 빌드를 차단합니다.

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

## 3. 운영 파이프라인 요약

| 단계 | 트리거 | 실행 내용 | 안전장치 |
|---|---|---|---|
| **테스트 검증** | PR / 태그 푸시 | Node 18 · 24 매트릭스 `npm test` | 94개 단위·통합 테스트 통과 필수 |
| **npm 릴리즈** | `v*.*.*` 태그 | OIDC `npm publish --provenance` + GitHub Release | 태그–버전 일치 검증 + 이미 발행된 버전 스킵 |
| **웹 배포** | `web/**` 변경 | Cloudflare Workers 배포 (`search-visibility.js.org`) | 배포 전 워커 테스트 통과 필수 |
| **소비자 CI 게이트** | 블로그 PR / push | `npx search-visibility --fail-on-findings` | `canonical`, `hreflang`, `noindex`, OG 누락 시 실패 |

## 검증 절차

로컬에서 빌드된 정적 사이트를 대상으로 동일한 게이트를 재현할 수 있습니다.

```bash
npm run build
npx --yes search-visibility https://ai-team.shaul.kr/ --crawl --max-pages 40 --fail-on-findings --lang ko
```
