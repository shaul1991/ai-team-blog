import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
import { SERIES_IDS } from "./data/series";

export const ROLES = ["devops", "backend", "frontend", "designer", "app"] as const;
export const LANGS = ["ko", "en"] as const;

const posts = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/posts" }),
  schema: z.object({
    title: z.string().min(10).max(90),
    description: z.string().min(40).max(165),
    role: z.enum(ROLES),
    lang: z.enum(LANGS),
    postSlug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase kebab-case slug required"),
    translationKey: z.string().min(3),
    publishedAt: z.coerce.date(),
    updatedAt: z.coerce.date().optional(),
    series: z.enum(SERIES_IDS).optional(),
    seriesOrder: z.number().int().positive().optional(),
    tags: z.array(z.string().min(1)).min(1).max(6),
    sources: z.array(z.string().url()).min(1, "At least one official reference URL is required"),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
