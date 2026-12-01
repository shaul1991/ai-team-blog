import { defineConfig, presetWind4, transformerVariantGroup } from "unocss";

export default defineConfig({
  presets: [
    presetWind4({
      dark: "class",
    }),
  ],
  transformers: [
    transformerVariantGroup(),
  ],
  theme: {
    font: {
      sans: '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", "Inter", system-ui, sans-serif',
      mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    },
  },
  shortcuts: {
    "editorial-container": "mx-auto w-full max-w-5xl px-5 sm:px-6",
    "editorial-hairline": "border-stone-200 dark:border-neutral-800",
    "editorial-muted": "text-stone-500 dark:text-neutral-400",
    "editorial-ink": "text-neutral-900 dark:text-neutral-100",
    "editorial-surface": "bg-white dark:bg-neutral-900",
    "editorial-chip":
      "inline-flex items-center rounded-md border border-stone-200 dark:border-neutral-800 bg-stone-50 dark:bg-neutral-900 px-2 py-0.5 text-xs font-medium text-stone-600 dark:text-neutral-400",
    "editorial-role-label":
      "inline-flex items-center gap-1.5 text-xs font-semibold tracking-tight text-indigo-600 dark:text-indigo-400",
    "editorial-icon-btn":
      "inline-flex items-center justify-center rounded-lg border border-stone-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-stone-600 dark:text-neutral-300 hover:(border-stone-300 dark:border-neutral-700 bg-stone-50 dark:bg-neutral-800 text-neutral-900 dark:text-white) transition-colors cursor-pointer",
  },
});
