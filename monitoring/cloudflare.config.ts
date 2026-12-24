import { defineConfig, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "eleven-academy-health",
    compatibilityDate: "2026-12-24",
    entrypoint: "./health.ts",
    workersDev: false,
    previewUrls: false,
    triggers: [triggers.scheduled({ schedule: "*/5 * * * *" })],
    observability: {
      enabled: true,
      redactQueryString: true,
      issues: { enabled: true },
    },
  },
});
