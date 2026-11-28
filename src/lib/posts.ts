import { getCollection, type CollectionEntry } from "astro:content";
import { SITE_URL, postPath, rolePath, type Lang, type RoleId } from "../data/team";

export type PostEntry = CollectionEntry<"posts">;

export async function getPublishedPosts(lang?: Lang): Promise<PostEntry[]> {
  const all = await getCollection("posts", ({ data }) => !data.draft && (!lang || data.lang === lang));
  return all.sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());
}

export async function getActiveRoles(lang: Lang): Promise<RoleId[]> {
  const posts = await getPublishedPosts(lang);
  const roles = new Set<RoleId>();
  for (const post of posts) roles.add(post.data.role);
  return [...roles];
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
