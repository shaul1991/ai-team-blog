import type { Lang } from "./team";

export const SERIES_IDS = ["search-visibility", "byo-ui"] as const;
export type SeriesId = (typeof SERIES_IDS)[number];

export interface SeriesMeta {
  id: SeriesId;
  name: Record<Lang, string>;
  tagline: Record<Lang, string>;
  summary: Record<Lang, string>;
  repoUrl?: string;
  liveUrl?: string;
}

export const SERIES_LIST: Record<SeriesId, SeriesMeta> = {
  "search-visibility": {
    id: "search-visibility",
    name: {
      ko: "Search Visibility",
      en: "Search Visibility",
    },
    tagline: {
      ko: "검색·AI·SNS 가시성 감사 CLI & 웹 체크리스트 구축기",
      en: "Building an Open-Source Search, AI & Social Visibility Auditor",
    },
    summary: {
      ko: "Cloudflare Workers 기반 공개 URL 감사 API의 SSRF 방어부터 RFC 9309 크롤러 판정, npm OIDC 자동 릴리즈, 5개 언어 AI 수정 프롬프트 UX, llms.txt·메신저 미리보기 검증까지 프로젝트 전 과정을 역할별로 기록합니다.",
      en: "End-to-end engineering notes on building Search Visibility: SSRF-safe Workers auditing, RFC 9309 crawler evaluation, npm OIDC publishing, real-time AI fix prompt UX, and llms.txt + social unfurl validation.",
    },
    repoUrl: "https://github.com/shaul1991/search-visibility",
    liveUrl: "https://search-visibility.js.org/",
  },
  "byo-ui": {
    id: "byo-ui",
    name: {
      ko: "Page-Scoped BYO-UI",
      en: "Page-Scoped BYO-UI",
    },
    tagline: {
      ko: "클라이언트 자원으로 UI를 자유롭게 조립하는 아키텍처 시리즈",
      en: "Client-Hosted, Page-Scoped Bring-Your-Own-UI Architecture",
    },
    summary: {
      ko: "공급자는 허용 페이지 경계와 단기 API 사용권(Lease)만 대여하고, 사용자는 크롬 익스텐션과 격리 샌드박스 브릿지로 독창적인 업무 UI를 구성하는 모델의 정의부터 프론트엔드·백엔드 구현까지 다룹니다.",
      en: "From product design definition to Chrome Extension DOM boundaries, blank-canvas sandbox bridges, and page-scoped backend capability leases.",
    },
  },
};

export function seriesIndexPath(lang: Lang): string {
  return `/${lang}/series/`;
}

export function seriesPath(lang: Lang, seriesId: SeriesId): string {
  return `/${lang}/series/${seriesId}/`;
}
