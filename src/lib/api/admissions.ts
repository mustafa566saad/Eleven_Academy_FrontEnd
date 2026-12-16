import { apiClient as api } from "./client";
import type { PagedResult } from "@/types/api";
import type * as A from "@/types/admissions";
import type { EnrollmentRequestStatus, RedemptionStatus } from "@/types/enums";
const mine = "/me/enrollment-requests",
  requests = "/admin/enrollment-requests",
  discounts = "/admin/pricing/discounts";
type Range = { from?: string; to?: string };
type Page = { page: number; pageSize: number };
export async function catalog<T>(
  path: string,
  signal?: AbortSignal,
  skipAuth = true,
  params: Record<string, string | boolean> = {},
) {
  const items: T[] = [];
  for (let page = 1; ; page++) {
    const data = await api.get<PagedResult<T>>(path, {
      signal,
      skipAuth,
      params: { ...params, page, pageSize: 100 },
    });
    items.push(...data.items);
    if (!data.hasNextPage) return items;
  }
}
export const admissions = {
  enrollment: (id: string, signal?: AbortSignal) =>
    api.get<A.EnrollmentDetailDto>(
      "/admin/enrollments/" + encodeURIComponent(id),
      { signal },
    ),
  installments: (id: string, signal?: AbortSignal) =>
    api.get<A.EnrollmentInstallmentsDto>(
      "/admin/enrollments/" + encodeURIComponent(id) + "/installments",
      { signal },
    ),
  cohorts: (id: string, s?: AbortSignal) =>
    catalog<A.AvailableCohort>("/courses/" + id + "/available-cohorts", s),
  plans: (id: string, s?: AbortSignal) =>
    catalog<A.PublicPlan>("/courses/" + id + "/pricing-plans", s),
  packages: (s?: AbortSignal) => catalog<A.PublicPackage>("/packages", s),
  preview: (body: A.Selection, signal?: AbortSignal) =>
    api.post<A.Quote>(mine + "/preview", body, { signal }),
  submit: (body: A.Submission, id?: string) =>
    id
      ? api.patch<A.RequestDetail>(mine + "/" + id + "/reconfirm", body)
      : api.post<A.RequestDetail>(mine, body),
  cancel: (id: string, body: A.Cancellation) =>
    api.patch<A.RequestDetail>(mine + "/" + id + "/cancel", body),
  list: (
    params: Page & { status?: EnrollmentRequestStatus },
    signal?: AbortSignal,
  ) => api.get<PagedResult<A.RequestSummary>>(mine, { params, signal }),
  detail: (id: string, signal?: AbortSignal) =>
    api.get<A.RequestDetail>(mine + "/" + id, { signal }),
  queue: (filters: A.AdmissionsFilter, signal?: AbortSignal) =>
    api.get<PagedResult<A.AdminRow>>(requests, {
      params: { ...filters },
      signal,
    }),
  stats: (params: Range, signal?: AbortSignal) =>
    api.get<A.AdmissionsStats>(requests + "/statistics", { params, signal }),
  review: (id: string, signal?: AbortSignal) =>
    api.get<A.AdminDetail>(requests + "/" + id, { signal }),
  decide: (
    id: string,
    action: "approve" | "reject" | "waitlist" | "cancel",
    body: A.Decision,
  ) => api.patch<A.AdminDetail>(requests + "/" + id + "/" + action, body),
  payment: (id: string, body: A.AdmissionPayment) =>
    api.post<A.AdminDetail>(requests + "/" + id + "/payments", body),
  cash: (id: string, body: A.CashReturn) =>
    api.post<A.AdminDetail>(requests + "/" + id + "/cash-return", body),
  trial: (id: string, body: A.TrialSetting) =>
    api.patch<A.TrialSetting>("/admin/cohorts/" + id + "/trial", body),
  discounts: (filters: A.DiscountFilters, signal?: AbortSignal) =>
    api.get<PagedResult<A.AdminDiscountDto>>(discounts, {
      params: { ...filters },
      signal,
    }),
  discount: (id: string, signal?: AbortSignal) =>
    api.get<A.AdminDiscountDto>(discounts + "/" + id, { signal }),
  create: (body: A.CreateDiscountRequest) =>
    api.post<A.AdminDiscountDto>(discounts, body),
  update: (
    id: string,
    change:
      | { method: "patch"; body: A.DiscountPatch }
      | { method: "put"; body: A.UpdateDiscountRequest },
  ) =>
    api[change.method]<A.AdminDiscountDto>(discounts + "/" + id, change.body),
  status: (id: string, body: A.DiscountStatus) =>
    api.patch<A.AdminDiscountDto>(discounts + "/" + id + "/status", body),
  remove: (id: string) => api.delete(discounts + "/" + id),
  statistics: (id: string, params: Range, signal?: AbortSignal) =>
    api.get<A.PromotionStatistics>(discounts + "/" + id + "/statistics", {
      params,
      signal,
    }),
  redemptions: (
    id: string,
    params: Page & Range & { status?: RedemptionStatus },
    signal?: AbortSignal,
  ) =>
    api.get<PagedResult<A.RedemptionDto>>(
      discounts + "/" + id + "/redemptions",
      { params, signal },
    ),
  calculate: (body: A.CalculatePriceRequest, signal?: AbortSignal) =>
    api.post<A.PriceBreakdown>("/admin/pricing/calculate", body, { signal }),
};
