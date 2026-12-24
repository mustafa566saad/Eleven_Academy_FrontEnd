const site = "https://eleven-academy-front-end.elevenacademy11m.workers.dev";

async function check(url: string, kind: "homepage" | "courses" | "database") {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(10000),
    redirect: "error",
    headers: { "Cache-Control": "no-cache" },
  });
  if (response.status !== 200) throw new Error("Unexpected status");
  if (kind === "homepage") {
    if (!/<h1\b/i.test(await response.text())) throw new Error("Missing heading");
    return;
  }
  const data = await response.json();
  if (kind === "courses") {
    if (!Array.isArray(data?.items ?? data)) throw new Error("Invalid catalog");
    return;
  }
  if (data?.status !== "Healthy" ||
    !data.checks?.some((entry: { name: string; status: string }) =>
      entry.name === "database" && entry.status === "Healthy")) {
    throw new Error("Unhealthy database or API");
  }
}

const monitor = {
  async scheduled() {
    const probes = [
      [site + "/ar", "homepage"],
      [site + "/api/v1/courses?lang=ar", "courses"],
      ["https://elevenacademy.runasp.net/health", "database"],
    ] as const;
    const results = await Promise.allSettled(probes.map(async ([url, kind]) => {
      try {
        await check(url, kind);
      } catch {
        await check(url, kind);
      }
    }));
    const failed = probes.filter((_, i) => results[i].status === "rejected");
    if (failed.length) throw new Error("Eleven Academy unavailable: " + failed.map(p => p[1]).join(", "));
  },
};

export default monitor;
