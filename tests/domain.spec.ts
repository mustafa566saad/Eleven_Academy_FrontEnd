import { expect, test } from "@playwright/test";
import {
  DiscountScope as Scope,
  EnrollmentRequestStatus as S,
  NotificationType,
  PricingPlanType,
  InstallmentStatus,
} from "../src/types/enums";
import {
  requestActions,
  normalizeCode,
  validMoney,
  operationKey,
  utc,
  period,
  scopeFields,
  targets,
  discountUpdate,
  date,
  money,
} from "../src/lib/admissions/domain";
import { hasAllPermissions } from "../src/lib/auth/rbac";
import data from "./fixtures/admissions.json" with { type: "json" };
import en from "../src/messages/en.json" with { type: "json" };
import ar from "../src/messages/ar.json" with { type: "json" };
const { offer } = data;
test("wire enum values", () =>
  expect([
    Scope.Plan,
    Scope.Cohort,
    PricingPlanType.Monthly,
    NotificationType.Admission,
    InstallmentStatus.Paid,
    S.Enrolled,
  ]).toEqual([3, 5, 2, 6, 1, 6]));
test("pending and FIFO", () => {
  expect(requestActions(S.Pending, 0, false).waitlist).toBe(true);
  expect(requestActions(S.Waitlisted, 0, false).waitlist).toBe(false);
  expect(requestActions(S.Pending, 0, true).approve).toBe(false);
});
test("terminal actions", () => {
  for (const s of [S.Rejected, S.Cancelled, S.Expired, S.Enrolled])
    expect(Object.values(requestActions(s, 0, false)).some(Boolean)).toBe(
      false,
    );
});
test("return and receipts", () => {
  expect(requestActions(S.Approved, 0, false).payments).toBe(true);
  expect(requestActions(S.Expired, 50, false)["cash-return"]).toBe(true);
});
test("combined permissions", () => {
  const user = {
    id: "test",
    email: "",
    roles: ["Admin"],
    permissions: ["admissions.read"],
    phone: null,
    firstName: "",
    lastName: "",
    timeZone: null,
    preferredLanguage: null,
  };
  expect(hasAllPermissions(user, ["admissions.read", "payments.write"])).toBe(
    false,
  );
  expect(
    hasAllPermissions({ ...user, roles: ["SuperAdmin"] }, [
      "admissions.read",
      "payments.write",
    ]),
  ).toBe(true);
});
test("positive amounts and percentage ceiling", () => {
  for (const x of ["0", "-2", "1e1", "1.234", "", "100.01"])
    expect(validMoney(x, 100)).toBe(false);
  expect(validMoney("100.00", 100)).toBe(true);
  expect(validMoney("0.01")).toBe(true);
});
test("case-insensitive codes", () =>
  expect(normalizeCode(" eleven20 ")).toBe("ELEVEN20"));
test("date only and Cairo DST", () => {
  expect(date("2026-12-15", "en")).toContain("15");
  expect(utc("2026-07-01T12:00")).toContain("09:00");
  expect(utc("2026-12-01T12:00")).toContain("10:00");
  expect(utc("2026-04-24T00:30")).toBeNull();
  expect(period("2026-12-01T12:00", "2026-12-01T12:00").invalid).toBe(true);
});
test("EGP cents", () => expect(money(10.25, "en")).toContain("10.25"));
test("retry IDs", () => {
  const key = operationKey(),
    id = key([20]);
  expect(key([20])).toBe(id);
  expect(key([21])).not.toBe(id);
  expect(key([20])).not.toBe(id);
});
test("legacy target", () => {
  expect(scopeFields[Scope.Plan]).toBe("planIds");
  expect(targets({ ...offer, courseIds: null })).toEqual([offer.scopeEntityId]);
});
test("PATCH clears and rowversion", () => {
  const v = discountUpdate(offer, {
    name: "test",
    code: offer.code,
    type: 1,
    value: 20,
    scope: 1,
  });
  expect(v.method).toBe("patch");
  expect(v.body).toMatchObject({
    version: offer.version,
    clearAudience: true,
    clearCap: true,
    clearLimits: true,
    clearDates: true,
  });
});
test("mode changes require replacement", () =>
  expect(
    discountUpdate(offer, { name: "test", type: 1, value: 20, scope: 1 })
      .method,
  ).toBe("put"));
test("translations and status labels", () => {
  expect(Object.keys(en.admissions)).toEqual(Object.keys(ar.admissions));
  for (let i = 0; i < 7; i++)
    expect(Object.hasOwn(en.admissions, "s" + i)).toBe(true);
});
