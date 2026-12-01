import atlasData from "./ui-pattern-atlas.json";

export type AtlasGroupId =
  | "components"
  | "screen-patterns"
  | "ux-psychology"
  | "design-styles"
  | "ui-comparisons";

export type AtlasItemKind = "pattern" | "concept" | "compare";

export interface LocalizedText {
  ko: string;
  en: string;
}

export interface AtlasGroup {
  id: AtlasGroupId;
  name: LocalizedText;
  categoryCount: number;
  itemCount: number;
  categoryIds: string[];
}

export interface AtlasCategory {
  id: string;
  groupId: AtlasGroupId;
  name: LocalizedText;
  description: LocalizedText;
  count: number;
}

export interface AtlasItem {
  slug: string;
  kind: AtlasItemKind;
  groupId: AtlasGroupId;
  categoryId: string;
  title: LocalizedText;
  summary: LocalizedText;
  url: LocalizedText;
}

export interface UiPatternAtlasDataset {
  meta: {
    id: string;
    name: string;
    tagline: LocalizedText;
    url: string;
    enUrl: string;
    roadmapUrl: string;
    repositoryUrl: string;
    hosting: string;
    languages: ("ko" | "en")[];
    codeStack: string[];
    features: string[];
    stats: {
      totalGroups: number;
      totalCategories: number;
      totalItems: number;
      kindCounts: Record<AtlasItemKind, number>;
    };
    capturedAt: string;
  };
  groups: AtlasGroup[];
  categories: AtlasCategory[];
  items: AtlasItem[];
}

export const UI_PATTERN_ATLAS = atlasData as UiPatternAtlasDataset;

export function getUiPatternsByGroup(groupId: AtlasGroupId): AtlasItem[] {
  return UI_PATTERN_ATLAS.items.filter((item) => item.groupId === groupId);
}

export function getUiPatternsByCategory(categoryId: string): AtlasItem[] {
  return UI_PATTERN_ATLAS.items.filter((item) => item.categoryId === categoryId);
}

export function getUiPatternBySlug(slug: string): AtlasItem | undefined {
  return UI_PATTERN_ATLAS.items.find((item) => item.slug === slug);
}

export function findUiPatterns(query: string): AtlasItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return UI_PATTERN_ATLAS.items.filter(
    (item) =>
      item.slug.toLowerCase().includes(q) ||
      item.title.ko.toLowerCase().includes(q) ||
      item.title.en.toLowerCase().includes(q) ||
      item.summary.ko.toLowerCase().includes(q) ||
      item.summary.en.toLowerCase().includes(q),
  );
}
