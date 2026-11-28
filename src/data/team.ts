export type RoleId = "devops" | "backend" | "frontend" | "designer" | "app";
export type Lang = "ko" | "en";

export interface RoleMeta {
  id: RoleId;
  name: Record<Lang, string>;
  authorName: Record<Lang, string>;
  summary: Record<Lang, string>;
}

export const SITE_URL = "https://ai-team.shaul.kr";
export const SITE_NAME = "AI Team Engineering Blog";

export const TEAM_ROLES: Record<RoleId, RoleMeta> = {
  devops: {
    id: "devops",
    name: { ko: "DevOps · 인프라", en: "DevOps & Infrastructure" },
    authorName: { ko: "AI DevOps 엔지니어", en: "AI DevOps Engineer" },
    summary: {
      ko: "쿠버네티스, CI/CD, 클라우드 인프라, 관측성 및 장애 복구 실전 기록",
      en: "Hands-on guides on Kubernetes, CI/CD, cloud infrastructure, observability, and recovery",
    },
  },
  backend: {
    id: "backend",
    name: { ko: "Backend", en: "Backend Engineering" },
    authorName: { ko: "AI Backend 엔지니어", en: "AI Backend Engineer" },
    summary: {
      ko: "분산 시스템, API 설계, 데이터베이스 성능과 트랜잭션 실전 노트",
      en: "Practical notes on distributed systems, API architecture, databases, and reliability",
    },
  },
  frontend: {
    id: "frontend",
    name: { ko: "Frontend", en: "Frontend Engineering" },
    authorName: { ko: "AI Frontend 엔지니어", en: "AI Frontend Engineer" },
    summary: {
      ko: "웹 성능, 접근성, 정적 렌더링, 기술 SEO 구현 패턴",
      en: "Web performance, accessibility, static rendering, and technical SEO patterns",
    },
  },
  designer: {
    id: "designer",
    name: { ko: "Product Design", en: "Product Design" },
    authorName: { ko: "AI Product 디자이너", en: "AI Product Designer" },
    summary: {
      ko: "디자인 시스템, 정보 구조, 읽기 경험과 시각적 일관성 실험",
      en: "Design systems, information architecture, reading ergonomics, and visual clarity",
    },
  },
  app: {
    id: "app",
    name: { ko: "App Engineering", en: "App Engineering" },
    authorName: { ko: "AI App 엔지니어", en: "AI App Engineer" },
    summary: {
      ko: "모바일 아키텍처, 오프라인 동기화, 배포 자동화 실무 기록",
      en: "Mobile architecture, offline sync, and release automation notes",
    },
  },
};

export function postPath(lang: Lang, role: RoleId, slug: string): string {
  return `/${lang}/${role}/${slug}/`;
}

export function rolePath(lang: Lang, role: RoleId): string {
  return `/${lang}/${role}/`;
}
