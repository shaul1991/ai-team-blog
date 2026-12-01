import { getCollection, type CollectionEntry } from "astro:content";
import { SITE_URL, TEAM_ROLES, postPath, rolePath, type Lang, type RoleId } from "../data/team";
import { SERIES_IDS, seriesPath, type SeriesId } from "../data/series";

export type PostEntry = CollectionEntry<"posts">;

export interface SearchItem {
  title: string;
  description: string;
  role: RoleId;
  roleName: string;
  tags: string[];
  href: string;
  date: string;
}

export async function getPublishedPosts(lang?: Lang): Promise<PostEntry[]> {
  const all = await getCollection("posts", ({ data }) => !data.draft && (!lang || data.lang === lang));
  return all.sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());
}

export async function getActiveRoles(lang: Lang): Promise<RoleId[]> {
  const posts = await getPublishedPosts(lang);
  const roleOrder: RoleId[] = ["devops", "backend", "frontend", "designer", "app"];
  const present = new Set<RoleId>(posts.map((p) => p.data.role));
  return roleOrder.filter((r) => present.has(r));
}

export function estimateReadingMinutes(body: string | undefined, lang: Lang): number {
  if (!body) return 1;
  const plain = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]+`/g, " ")
    .replace(/[#>*_\-|[\]()]/g, " ")
    .trim();
  if (lang === "ko") {
    const chars = plain.replace(/\s+/g, "").length;
    return Math.max(1, Math.round(chars / 480));
  }
  const words = plain.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function buildSearchItems(posts: PostEntry[], lang: Lang): SearchItem[] {
  return posts
    .filter((p) => p.data.lang === lang)
    .map((p) => ({
      title: p.data.title,
      description: p.data.description,
      role: p.data.role,
      roleName: TEAM_ROLES[p.data.role].name[lang],
      tags: p.data.tags,
      href: postPath(lang, p.data.role, p.data.postSlug),
      date: p.data.publishedAt.toISOString().slice(0, 10),
    }));
}

export function getRelatedAndAdjacentPosts(allPosts: PostEntry[], current: PostEntry) {
  const sameLang = allPosts
    .filter((p) => p.data.lang === current.data.lang)
    .sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());

  const idx = sameLang.findIndex(
    (p) => p.data.role === current.data.role && p.data.postSlug === current.data.postSlug,
  );
  const newer = idx > 0 ? sameLang[idx - 1] : undefined;
  const older = idx >= 0 && idx < sameLang.length - 1 ? sameLang[idx + 1] : undefined;

  const currentTags = new Set(current.data.tags);
  const related = sameLang
    .filter((p) => !(p.data.role === current.data.role && p.data.postSlug === current.data.postSlug))
    .map((p) => {
      let score = p.data.role === current.data.role ? 3 : 0;
      for (const t of p.data.tags) if (currentTags.has(t)) score += 2;
      return { post: p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.post);

  return { newer, older, related };
}

export function alternatesForPost(allPosts: PostEntry[], post: PostEntry): { hreflang: string; href: string }[] {
  const siblings = allPosts.filter((p) => p.data.translationKey === post.data.translationKey);
  const links: { hreflang: string; href: string }[] = siblings.map((p) => ({
    hreflang: p.data.lang,
    href: new URL(postPath(p.data.lang, p.data.role, p.data.postSlug), SITE_URL).href,
  }));
  const ko = links.find((l) => l.hreflang === "ko") ?? links[0];
  if (ko) links.push({ hreflang: "x-default", href: ko.href });
  return links;
}

export function alternatesForRole(allPosts: PostEntry[], role: RoleId): { hreflang: string; href: string }[] {
  const langs: Lang[] = ["ko", "en"];
  const links: { hreflang: string; href: string }[] = langs
    .filter((lang) => allPosts.some((p) => p.data.lang === lang && p.data.role === role))
    .map((lang) => ({
      hreflang: lang,
      href: new URL(rolePath(lang, role), SITE_URL).href,
    }));
  const ko = links.find((l) => l.hreflang === "ko") ?? links[0];
  if (ko) links.push({ hreflang: "x-default", href: ko.href });
  return links;
}

export async function getActiveSeries(lang: Lang): Promise<SeriesId[]> {
  const posts = await getPublishedPosts(lang);
  const present = new Set<SeriesId>();
  for (const p of posts) {
    if (p.data.series) present.add(p.data.series);
  }
  return SERIES_IDS.filter((id) => present.has(id));
}

export function getSeriesPosts(allPosts: PostEntry[], lang: Lang, seriesId: SeriesId): PostEntry[] {
  return allPosts
    .filter((p) => p.data.lang === lang && p.data.series === seriesId)
    .sort((a, b) => {
      const ao = a.data.seriesOrder ?? 999;
      const bo = b.data.seriesOrder ?? 999;
      if (ao !== bo) return ao - bo;
      return a.data.publishedAt.getTime() - b.data.publishedAt.getTime();
    });
}

export function alternatesForSeries(allPosts: PostEntry[], seriesId: SeriesId): { hreflang: string; href: string }[] {
  const langs: Lang[] = ["ko", "en"];
  const links: { hreflang: string; href: string }[] = langs
    .filter((lang) => allPosts.some((p) => p.data.lang === lang && p.data.series === seriesId))
    .map((lang) => ({
      hreflang: lang,
      href: new URL(seriesPath(lang, seriesId), SITE_URL).href,
    }));
  const ko = links.find((l) => l.hreflang === "ko") ?? links[0];
  if (ko) links.push({ hreflang: "x-default", href: ko.href });
  return links;
}
