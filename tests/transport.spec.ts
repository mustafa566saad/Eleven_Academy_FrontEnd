import { test, expect } from "@playwright/test";
import { admissions } from "../src/lib/api/admissions";
import {
  getMyEnrollments,
  getMyEnrollmentInstallments,
  getMyPayments,
  markNotificationRead,
  markAllNotificationsRead,
} from "../src/lib/api/endpoints/student";
import { changeEnrollmentStatus } from "../src/lib/api/endpoints/admin";
import { EnrollmentAction } from "../src/types/enums";
import data from "./fixtures/admissions.json" with { type: "json" };
import { apiClient, refreshAccessToken, setSessionExpiredHandler } from "../src/lib/api/client";
import { tokenStore } from "../src/lib/auth/token-store";
import { cooldownExpiry } from "../src/lib/auth/rate-limit";
import type { AuthResponseDto } from "../src/types/auth";
const { offer } = data;

test("HTTP errors retain status, validation fields and problem details", async () => {
  const original = globalThis.fetch;
  try {
    for (const status of [400, 401, 403, 404, 500]) {
      const problem = { status, detail: "original", errors: { Email: ["invalid"] } };
      globalThis.fetch = async () => Response.json(problem, { status });
      await expect(apiClient.post("/Auth/login", {}, { skipAuth: true })).rejects.toMatchObject({
        status, problem, isValidationError: status === 400, isUnauthorized: status === 401,
        isForbidden: status === 403, isNotFound: status === 404,
      });
    }
  } finally {
    globalThis.fetch = original;
  }
});

test("concurrent 401s share refresh, preserve session on 429 and never replay writes", async () => {
  const original = globalThis.fetch;
  const originalNow = Date.now;
  let now = Date.now();
  Date.now = () => now;
  Object.assign(globalThis, {
    window: {
      location: new URL("https://academy.example"), clearTimeout,
      get localStorage() { throw new Error("storage unavailable"); },
    },
    document: { cookie: "" },
  });
  const session = {
    user: {}, accessToken: "original", expiresAt: new Date(now + 20_000).toISOString(),
  } as AuthResponseDto;
  let refreshes = 0, writes = 0, expired = 0;
  const limited = { status: 429, detail: "slow down" };
  try {
    tokenStore.setSession(session);
    setSessionExpiredHandler(() => expired++);
    globalThis.fetch = async (url, options) => {
      if (String(url).includes("/api/session/refresh")) {
        refreshes++;
        if (refreshes === 1) {
          return Response.json(limited, { status: 429, headers: { "retry-after": "15" } });
        }
        return Response.json({
          ...session, accessToken: "fresh-" + refreshes, expiresAt: new Date(now + 30_000).toISOString(),
        });
      }
      if (options?.method === "POST") writes++;
      else if (new Headers(options?.headers).get("Authorization")?.startsWith("Bearer fresh-")) {
        return Response.json("success");
      }
      return Response.json({ status: 401 }, { status: 401 });
    };
    const results = await Promise.allSettled([
      apiClient.get("/one"), apiClient.get("/two"), apiClient.post("/write", {}),
    ]);
    for (const result of results) {
      expect(result).toMatchObject({
        status: "rejected", reason: { status: 429, problem: limited, policy: "refresh", retryAt: now + 15_000 },
      });
    }
    expect(cooldownExpiry("refresh", now + 5000)).toBe(now + 15_000);
    await expect(refreshAccessToken()).rejects.toMatchObject({ status: 429 });
    await expect(apiClient.get("/three")).rejects.toMatchObject({ status: 429 });
    expect([refreshes, writes, expired]).toEqual([1, 1, 0]);
    expect(tokenStore.hasSession()).toBe(true);
    expect(tokenStore.getAccessToken()).toBe("original");
    now += 21_000;
    expect(tokenStore.getAccessToken()).toBeNull();
    expect(await apiClient.get("/after")).toBe("success");
    expect(refreshes).toBe(2);
    await expect(apiClient.post("/write", {})).rejects.toMatchObject({ status: 401 });
    expect([refreshes, writes, expired]).toEqual([3, 2, 0]);
  } finally {
    tokenStore.clearSession();
    setSessionExpiredHandler(null);
    globalThis.fetch = original;
    Date.now = originalNow;
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "document");
  }
});

// Exercise the real client serializer with an in-memory transport only.
test("remaining v1 operations preserve methods, paths and payloads", async () => {
  const calls: [string, string, unknown][] = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    const { pathname } = new URL(String(url));
    calls.push([
      options?.method ?? "GET",
      pathname,
      options?.body ? JSON.parse(String(options.body)) : null,
    ]);
    return new Response(null, { status: 204 });
  };
  try {
    const decision = { version: "v1", clientRequestId: "cancel", reason: "test" };
    const automatic = { name: "Discount", type: offer.type, value: 10, code: null, version: offer.version };
    await admissions.decide("req", "cancel", decision);
    await admissions.trial("group", { isTrial: true });
    await admissions.update("promo", { method: "put", body: automatic });
    await admissions.remove("promo");
    await getMyEnrollments();
    await getMyEnrollmentInstallments("enrollment");
    await getMyPayments();
    await markNotificationRead("notice");
    await markAllNotificationsRead();
    await changeEnrollmentStatus("enrollment", { action: EnrollmentAction.Suspend });
    expect(calls).toEqual([
      ["PATCH", "/api/v1/admin/enrollment-requests/req/cancel", decision],
      ["PATCH", "/api/v1/admin/cohorts/group/trial", { isTrial: true }],
      ["PUT", "/api/v1/admin/pricing/discounts/promo", automatic],
      ["DELETE", "/api/v1/admin/pricing/discounts/promo", null],
      ["GET", "/api/v1/me/enrollments", null],
      ["GET", "/api/v1/me/enrollments/enrollment/installments", null],
      ["GET", "/api/v1/me/payments", null],
      ["PATCH", "/api/v1/me/notifications/notice/read", null],
      ["POST", "/api/v1/me/notifications/read-all", null],
      ["PATCH", "/api/v1/admin/enrollments/enrollment/status", { action: 0 }],
    ]);
  } finally {
    globalThis.fetch = original;
  }
});
