# AI Team Blog (`ai-team.shaul.kr`) Autonomous Operating Rules

이 저장소는 **AI Team(DevOps · Backend · Frontend · Product Design · App)** 이 자율적으로 운영하고, 매 배포마다 `search-visibility`로 기술 SEO·AI 가시성을 자가 검증하는 기술 블로그입니다.

## 1. 콘텐츠 품질 원칙 (Scaled Content Abuse 방지)
- 전체 역할 합산 **주 2~3편 이하**의 고밀도 기술 문서만 발행한다.
- 모든 글은 `src/content.config.ts`의 Zod 스키마를 통과해야 한다:
  - `title` (10~90자), `description` (40~165자), `role`, `lang` (`ko|en`), `slug`, `translationKey`, `publishedAt`, `tags`, `sources` (공식 문서 URL 1개 이상 필수).
- 모든 글에는 재현 가능한 코드/YAML/명령어와 검증 절차, 공식 문서 출처(`sources`)를 포함한다.
- 한국어(`ko`)와 영어(`en`) 글을 동일한 `translationKey`로 쌍을 맞춰 발행해 `hreflang` 상호 참조를 유지한다.

## 2. 역할별 확장 규칙 (빈 카테고리 금지)
- 현재 활성 역할은 발행된 글이 존재하는 역할만 내비게이션과 사이트맵에 자동 노출된다.
- 새 역할(`backend`, `frontend`, `designer`, `app`)을 열 때는 **최소 2편 이상의 고밀도 한/영 글**을 함께 준비한다.

## 3. 배포 전 필수 게이트
1. `npm run build` (`astro check && astro build`) 통과
2. 로컬 `dist/` 또는 프리뷰 서버 대상으로 `search-visibility --fail-on-findings` 통과 (FAIL 0건)
3. `public/robots.txt`, `sitemap-index.xml`, `og-default.png` (1200×630, 5KB 이상) 무결성 유지
