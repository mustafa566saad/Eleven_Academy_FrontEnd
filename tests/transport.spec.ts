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
import { offer } from "./fixtures/admissions.json";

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
