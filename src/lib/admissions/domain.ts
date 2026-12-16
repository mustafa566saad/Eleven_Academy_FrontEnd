import { EnrollmentRequestStatus as S, DiscountScope } from "@/types/enums";
import type {
  AdminDiscountDto,
  CreateDiscountRequest,
  DiscountPatch,
} from "@/types/admissions";

export const normalizeCode = (code: string) => code.trim().toUpperCase();
export const codesOf = (codes: string) =>
  codes
    .split(/[,،\n]/)
    .map(normalizeCode)
    .filter(Boolean);
export function validMoney(s: string, max = Number.MAX_SAFE_INTEGER) {
  return (
    /^\d+(\.\d{1,2})?$/.test(s) &&
    Number(s) > 0 &&
    Math.round(Number(s) * 100) <= Math.round(max * 100)
  );
}
export const scopeFields = {
  [DiscountScope.All]: null,
  [DiscountScope.Course]: "courseIds",
  [DiscountScope.Plan]: "planIds",
  [DiscountScope.Package]: "packageIds",
  [DiscountScope.Cohort]: "cohortIds",
} as const;
export function targets(d: AdminDiscountDto) {
  const key = scopeFields[d.scope];
  return key
    ? d[key]?.length
      ? d[key]
      : d.scopeEntityId
        ? [d.scopeEntityId]
        : []
    : [];
}
export function discountUpdate(
  d: AdminDiscountDto,
  next: CreateDiscountRequest,
) {
  const version = d.version!;
  const {
    code,
    name,
    type,
    value,
    scope,
    globalLimit,
    perStudentLimit,
    startsAt,
    endsAt,
    isActive,
    stacking,
    maxDiscountAmount,
    eligibleStudentIds,
    courseIds,
    planIds,
    cohortIds,
    packageIds,
  } = next;
  // PATCH interprets null as "unchanged". Replace for asymmetric clears.
  if (
    Boolean(d.code) !== Boolean(code) ||
    (d.startsAt && !startsAt && endsAt) ||
    (d.endsAt && !endsAt && startsAt) ||
    (d.globalLimit && !globalLimit && perStudentLimit) ||
    ((d.perStudentLimit ?? d.perUserLimit) && !perStudentLimit && globalLimit)
  )
    return { method: "put" as const, body: { ...next, version } };
  const body: DiscountPatch = {
    version,
    code,
    name,
    type,
    value,
    scope,
    globalLimit,
    perStudentLimit,
    startsAt,
    endsAt,
    isActive,
    stacking,
    maxDiscountAmount,
    eligibleStudentIds,
    courseIds,
    planIds,
    cohortIds,
    packageIds,
    clearDates: !startsAt && !endsAt,
    clearCap: !maxDiscountAmount,
    clearLimits: !globalLimit && !perStudentLimit,
    clearAudience: !eligibleStudentIds,
  };
  return { method: "patch" as const, body };
}
export function requestActions(
  status: S,
  returnDue: number,
  needsConfirmation: boolean,
) {
  const review = status === S.Pending || status === S.Waitlisted;
  return {
    approve: review && !needsConfirmation,
    reject: review,
    waitlist: status === S.Pending,
    cancel: review || status === S.Approved,
    payments: status === S.Approved,
    "cash-return":
      returnDue > 0 && (status === S.Expired || status === S.Cancelled),
  };
}
// Bound to one mounted form. A timeout is ambiguous, so retry the identical operation with its original key.
export function operationKey() {
  let previous = "",
    id = "";
  return (operation: unknown) => {
    const key = JSON.stringify(operation);
    if (key !== previous) {
      id = crypto.randomUUID();
      previous = key;
    }
    return id;
  };
}
export const zone = "Africa/Cairo";
const clock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: zone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
export const localTime = (iso?: string | null) =>
  iso ? clock.format(new Date(iso)).replace(" ", "T") : "";
export function utc(local: string) {
  if (!local) return null;
  const target = local.length === 16 ? local + ":00" : local;
  const guess = Date.parse(target + "Z");
  if (!Number.isFinite(guess)) return null;
  // Sample offsets on both sides of a transition. Reject gaps and ambiguous wall times.
  const matches = new Set<string>();
  for (const delta of [-86400000, 86400000]) {
    const sample = guess + delta;
    const offset =
      Date.parse(localTime(new Date(sample).toISOString()) + "Z") - sample;
    const iso = new Date(guess - offset).toISOString();
    if (localTime(iso) === target) matches.add(iso);
  }
  return matches.size === 1 ? [...matches][0] : null;
}
export function period(from: string, to: string) {
  const a = utc(from),
    b = utc(to);
  return {
    from: a ?? undefined,
    to: b ?? undefined,
    invalid: Boolean((from && !a) || (to && !b) || (a && b && a >= b)),
  };
}
export function date(iso: string | null | undefined, locale: string) {
  if (!iso) return "—";
  const day = iso.length === 10;
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium",
    timeStyle: day ? undefined : "short",
    timeZone: day ? "UTC" : zone,
  }).format(new Date(iso));
}
export const money = (n: number, locale: string, currency = "EGP") =>
  new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    style: "currency",
    currency: currency || "EGP",
  }).format(n);
