import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://ai-team.shaul.kr",
  output: "static",
  trailingSlash: "always",
  integrations: [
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
