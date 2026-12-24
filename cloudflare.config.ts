import { bindings, defineConfig, defineWorker } from "cf/config";
import { createWorkersResponseStoreServiceBindingConfig } from "@vinext/cloudflare/cache/config";

const responseStore = await createWorkersResponseStoreServiceBindingConfig({
  worker: {
    name: "eleven-academy-front-end-response-store",
    compatibilityDate: "2026-12-24",
  },
  bucket: "eleven-academy-front-end-response-store-cache-bodies",
});

export const responseStoreServiceBinding = responseStore.serviceBindingWorker;

export default defineConfig({
  worker: defineWorker({
    ...responseStore.applicationWorker,
    name: "eleven-academy-front-end",
    entrypoint: "vinext/server/fetch-handler",
    observability: {
      enabled: true,
      redactQueryString: true,
      issues: { enabled: true },
      logs: { enabled: true, invocationLogs: true },
    },
    compatibilityDate: "2026-12-24",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ...responseStore.applicationWorker.env,
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
    },
  }),
});
