import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import UnoCSS from "@unocss/astro";
import remarkCjkFriendly from "remark-cjk-friendly";

export default defineConfig({
  site: "https://ai-team.shaul.kr",
  output: "static",
  trailingSlash: "always",
  markdown: {
    remarkPlugins: [remarkCjkFriendly],
    shikiConfig: {
      theme: "github-dark-default",
    },
  },
  integrations: [
    UnoCSS(),
    sitemap({
      i18n: {
        defaultLocale: "ko",
        locales: {
          ko: "ko-KR",
          en: "en-US",
        },
      },
    }),
  ],
});
