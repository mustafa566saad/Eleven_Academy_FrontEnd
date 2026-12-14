"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Banknote, Plus, RotateCcw, X } from "lucide-react";
import { queryKeys } from "@/lib/api/query-keys";
import {
  changeEnrollmentStatus,
  createAdminEnrollment,
  listAdminCohorts,
  listAdminEnrollments,
  listAdminPricingPlans,
  listAdminUsers,
  recordCashPayment,
  refundPayment,
} from "@/lib/api/endpoints/admin";
import { formatApiError } from "@/lib/api/errors";
import { formatEGP } from "@/lib/format/currency";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS } from "@/lib/auth/rbac";
import { EnrollmentAction, EnrollmentStatus } from "@/types/enums";
import { PermissionGate } from "@/components/shared/permission-gate";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { Button } from "@/components/ui/button";

function createIdempotencyKey(): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function AdminEnrollmentsPage() {
  const t = useTranslations("admin.enrollments");
  const tStudent = useTranslations("student");
  const tCommon = useTranslations("common");
  const tTable = useTranslations("common.table");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();

  // Create Enrollment drawer
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [studentId, setStudentId] = useState("");
  const [cohortId, setCohortId] = useState("");
  const [planId, setPlanId] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [firstDueDate, setFirstDueDate] = useState("");
  const [enrollNotes, setEnrollNotes] = useState("");

  // Cash Payment drawer (with stable per-attempt idempotency key)
  const [payingId, setPayingId] = useState<string | null>(null);
  const [payingMax, setPayingMax] = useState<number | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [payClientRequestId, setPayClientRequestId] = useState<string>("");

  // Refund drawer
  const [showRefundForm, setShowRefundForm] = useState(false);
  const [refundPaymentId, setRefundPaymentId] = useState("");
  const [refundReason, setRefundReason] = useState("");

  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const canReadEnrollments = hasPermission(PERMISSIONS.ENROLLMENTS_READ);
  const canReadUsers = hasPermission(PERMISSIONS.USERS_READ);
  const canReadCohorts = hasPermission(PERMISSIONS.COHORTS_READ);
  const canReadPricing = hasPermission(PERMISSIONS.PRICING_READ);

  const enrollmentsQuery = useQuery({
    queryKey: queryKeys.admin.enrollments({ page }),
    queryFn: () => listAdminEnrollments(page, 25),
    enabled: canReadEnrollments,
  });

  const studentsLookup = useQuery({
    queryKey: ["admin", "users", "lookup-students"],
    queryFn: () => listAdminUsers({ page: 1, pageSize: 50, isActive: true }),
    enabled: showCreateForm && canReadUsers,
  });

  const cohortsLookup = useQuery({
    queryKey: ["admin", "cohorts", "lookup-enroll"],
    queryFn: () => listAdminCohorts(1, 50),
    enabled: showCreateForm && canReadCohorts,
  });

  const plansLookup = useQuery({
    queryKey: ["admin", "pricing-plans", "lookup-enroll"],
    queryFn: () => listAdminPricingPlans(1, 50),
    enabled: showCreateForm && canReadPricing,
  });

  function invalidateFinancialQueries() {
    void queryClient.invalidateQueries({ queryKey: ["admin", "enrollments"] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard() });
    void queryClient.invalidateQueries({
      queryKey: ["admin", "reports", "revenue"],
    });
    void queryClient.invalidateQueries({
      queryKey: ["admin", "reports", "overdue"],
    });
    void queryClient.invalidateQueries({ queryKey: ["admin", "cohorts"] });
  }

  const createEnrollmentMutation = useMutation({
    mutationFn: () =>
      createAdminEnrollment({
        studentId,
        cohortId,
        planId,
        couponCodes: couponCode.trim() ? [couponCode.trim()] : null,
        firstDueDate: firstDueDate || null,
        notes: enrollNotes.trim() || null,
      }),
    onSuccess: () => {
      setShowCreateForm(false);
      setStudentId("");
      setCohortId("");
      setPlanId("");
      setCouponCode("");
      setFirstDueDate("");
      setEnrollNotes("");
      setErrorBanner(null);
      setSuccessBanner(tCommon("save"));
      invalidateFinancialQueries();
    },
    onError: (err) => {
      setSuccessBanner(null);
      setErrorBanner(formatApiError(err, tCommon("error")));
    },
  });

  const payMutation = useMutation({
    mutationFn: () => {
      if (!payingId) throw new Error("No enrollment selected");
      return recordCashPayment(payingId, {
        amount: Number(payAmount),
        notes: payNotes.trim() || null,
        clientRequestId: payClientRequestId || createIdempotencyKey(),
      });
    },
    onSuccess: () => {
      setPayingId(null);
      setPayingMax(null);
      setPayAmount("");
      setPayNotes("");
      setPayClientRequestId("");
      setErrorBanner(null);
      setSuccessBanner(t("recordPayment"));
      invalidateFinancialQueries();
    },
    onError: (err) => {
      setSuccessBanner(null);
      setErrorBanner(formatApiError(err, tCommon("error")));
    },
  });

  const refundMutation = useMutation({
    mutationFn: () =>
      refundPayment(refundPaymentId.trim(), refundReason.trim()),
    onSuccess: () => {
      setShowRefundForm(false);
      setRefundPaymentId("");
      setRefundReason("");
      setErrorBanner(null);
      setSuccessBanner(t("refund"));
      invalidateFinancialQueries();
    },
    onError: (err) => {
      setSuccessBanner(null);
      setErrorBanner(formatApiError(err, tCommon("error")));
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: EnrollmentAction }) =>
      changeEnrollmentStatus(id, { action }),
    onSuccess: () => {
      setErrorBanner(null);
      invalidateFinancialQueries();
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  function handleCreateEnrollment(e: FormEvent) {
    e.preventDefault();
    if (!studentId || !cohortId || !planId) return;
    createEnrollmentMutation.mutate();
  }

  function handleRecordPayment(e: FormEvent) {
    e.preventDefault();
    const num = Number(payAmount);
    if (!Number.isFinite(num) || num <= 0) {
      setErrorBanner("Payment amount must be greater than 0.");
      return;
    }
    if (payingMax !== null && num > payingMax) {
      setErrorBanner(
        `Payment amount cannot exceed outstanding balance (${formatEGP(payingMax, locale)}).`
      );
      return;
    }
    setErrorBanner(null);
    payMutation.mutate();
  }

  function handleRefund(e: FormEvent) {
    e.preventDefault();
    if (!refundPaymentId.trim() || !refundReason.trim()) return;
    refundMutation.mutate();
  }

  return (
    <div className="space-y-5 text-start">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <PermissionGate permission={PERMISSIONS.ENROLLMENTS_WRITE}>
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                setShowCreateForm((v) => !v);
                setShowRefundForm(false);
                setErrorBanner(null);
              }}
            >
              {showCreateForm ? (
                <X className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>
                {showCreateForm ? tCommon("cancel") : t("createEnrollment")}
              </span>
            </Button>
          </PermissionGate>
          <PermissionGate permission={PERMISSIONS.PAYMENTS_REFUND}>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowRefundForm((v) => !v);
                setShowCreateForm(false);
                setErrorBanner(null);
              }}
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t("refund")}</span>
            </Button>
          </PermissionGate>
        </div>
      </div>

      {errorBanner && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {errorBanner}
        </div>
      )}

      {successBanner && (
        <div className="rounded-lg border border-eleven-emerald/40 bg-eleven-emerald/10 px-4 py-3 text-sm text-eleven-emerald">
          {successBanner}
        </div>
      )}

      {/* Create Enrollment Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateEnrollment}
          className="space-y-4 rounded-xl border border-eleven-emerald/50 bg-card p-5"
        >
          <h2 className="text-base font-bold text-foreground">
            {t("createEnrollment")}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              required
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="">Student...</option>
              {(studentsLookup.data?.items ?? []).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.firstName} {u.lastName} ({u.email})
                </option>
              ))}
            </select>
            <select
              required
              value={cohortId}
              onChange={(e) => setCohortId(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="">Cohort...</option>
              {(cohortsLookup.data?.items ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code}
                </option>
              ))}
            </select>
            <select
              required
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="">Pricing Plan...</option>
              {(plansLookup.data?.items ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatEGP(p.price, locale)})
                </option>
              ))}
            </select>
            <input
              type="text"
              dir="ltr"
              placeholder="Coupon code (optional)"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 font-mono text-sm"
            />
            <input
              type="date"
              value={firstDueDate}
              onChange={(e) => setFirstDueDate(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            />
            <input
              type="text"
              placeholder={t("notes")}
              value={enrollNotes}
              onChange={(e) => setEnrollNotes(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            />
          </div>
          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              disabled={createEnrollmentMutation.isPending}
            >
              {createEnrollmentMutation.isPending
                ? tCommon("loading")
                : tCommon("save")}
            </Button>
          </div>
        </form>
      )}

      {/* Refund Payment Form */}
      {showRefundForm && (
        <form
          onSubmit={handleRefund}
          className="space-y-3 rounded-xl border border-destructive/40 bg-card p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              {t("refund")}
            </h2>
            <button
              type="button"
              onClick={() => setShowRefundForm(false)}
              className="rounded p-1 text-muted-foreground hover:bg-muted cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              dir="ltr"
              required
              placeholder="Payment ID (UUID)"
              value={refundPaymentId}
              onChange={(e) => setRefundPaymentId(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 font-mono text-sm"
            />
            <input
              type="text"
              required
              placeholder="Refund reason"
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            />
            <Button
              type="submit"
              variant="destructive"
              disabled={refundMutation.isPending}
            >
              <RotateCcw className="h-4 w-4" />
              <span>
                {refundMutation.isPending ? tCommon("loading") : t("refund")}
              </span>
            </Button>
          </div>
        </form>
      )}

      {/* Cash Payment Drawer/Panel */}
      {payingId && (
        <form
          onSubmit={handleRecordPayment}
          className="space-y-3 rounded-xl border border-eleven-emerald/50 bg-card p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              {t("recordPayment")}
            </h2>
            <button
              type="button"
              onClick={() => {
                setPayingId(null);
                setPayingMax(null);
                setPayNotes("");
                setPayClientRequestId("");
              }}
              className="rounded p-1 text-muted-foreground hover:bg-muted cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="number"
              min="0.01"
              max={payingMax ?? undefined}
              step="0.01"
              required
              placeholder={t("amountEgp")}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm tabular-nums"
            />
            <input
              type="text"
              placeholder={t("notes")}
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            />
            <Button
              type="submit"
              variant="primary"
              disabled={payMutation.isPending}
            >
              <Banknote className="h-4 w-4" />
              <span>
                {payMutation.isPending
                  ? tCommon("loading")
                  : t("recordPayment")}
              </span>
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-start">{tTable("student")}</th>
              <th className="px-4 py-3 text-start">{tTable("cohort")}</th>
              <th className="px-4 py-3 text-start">{tTable("paidTotal")}</th>
              <th className="px-4 py-3 text-start">{tTable("status")}</th>
              <th className="px-4 py-3 text-end">{tTable("actions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {(enrollmentsQuery.data?.items ?? []).map((enr) => {
              const canPay =
                enr.outstanding > 0 &&
                enr.status !== EnrollmentStatus.Cancelled;
              return (
                <tr key={enr.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-foreground">
                      {enr.studentName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {enr.studentEmail}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {enr.cohortCode}
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums">
                    <span className="font-bold text-eleven-emerald">
                      {formatEGP(enr.paidAmount, locale)}
                    </span>{" "}
                    / {formatEGP(enr.totalAmount, locale)}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="rounded bg-muted px-2 py-0.5 font-semibold">
                      {tStudent(`enrollmentStatuses.${enr.status}`)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <PermissionGate permission={PERMISSIONS.PAYMENTS_WRITE}>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={!canPay}
                          onClick={() => {
                            setPayingId(enr.id);
                            setPayingMax(enr.outstanding);
                            setPayAmount(String(enr.outstanding));
                            setPayNotes("");
                            setPayClientRequestId(createIdempotencyKey());
                            setErrorBanner(null);
                          }}
                        >
                          <Banknote className="h-3.5 w-3.5" />
                          <span>{t("recordPayment")}</span>
                        </Button>
                      </PermissionGate>
                      <PermissionGate permission={PERMISSIONS.ENROLLMENTS_WRITE}>
                        <select
                          aria-label={t("statusAction")}
                          disabled={statusMutation.isPending}
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value !== "") {
                              statusMutation.mutate({
                                id: enr.id,
                                action: Number(e.target.value) as EnrollmentAction,
                              });
                              e.target.value = "";
                            }
                          }}
                          className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
                        >
                          <option value="">{t("statusAction")}</option>
                          {enr.status !== EnrollmentStatus.Active && (
                            <option value={EnrollmentAction.Activate}>
                              Activate
                            </option>
                          )}
                          {enr.status !== EnrollmentStatus.Suspended && (
                            <option value={EnrollmentAction.Suspend}>
                              Suspend
                            </option>
                          )}
                          {enr.status !== EnrollmentStatus.Completed && (
                            <option value={EnrollmentAction.Complete}>
                              Complete
                            </option>
                          )}
                          {enr.status !== EnrollmentStatus.Cancelled && (
                            <option value={EnrollmentAction.Cancel}>
                              Cancel
                            </option>
                          )}
                        </select>
                      </PermissionGate>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {enrollmentsQuery.data && (
        <PaginationBar
          page={enrollmentsQuery.data.page}
          totalPages={enrollmentsQuery.data.totalPages}
          hasPreviousPage={enrollmentsQuery.data.hasPreviousPage}
          hasNextPage={enrollmentsQuery.data.hasNextPage}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
