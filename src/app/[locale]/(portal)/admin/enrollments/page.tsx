"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { admissions } from "@/lib/api/admissions";
import { State, Fact, card, button } from "@/components/admissions/ui";
import { validMoney } from "@/lib/admissions/domain";
import Calculator from "@/components/admissions/calculator";
import { useOperation, useLabels } from "@/components/admissions/ui";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Banknote, Plus, RotateCcw, X } from "lucide-react";
import { queryKeys } from "@/lib/api/query-keys";
import {
  changeEnrollmentStatus,
  listAdminEnrollments,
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

export default function AdminEnrollmentsPage() {
  return (
    <Suspense>
      <EnrollmentList />
    </Suspense>
  );
}
function EnrollmentList() {
  const params = useSearchParams(),
    refund = params.get("refund") ?? "",
    target = params.get("enrollmentId");
  const t = useTranslations("admin.enrollments");
  const tStudent = useTranslations("student");
  const tCommon = useTranslations("common");
  const tTable = useTranslations("common.table");
  const locale = useLocale();
  const { key, refresh } = useOperation();
  const { t: labels, cash, dt } = useLabels();
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();

  // Create Enrollment drawer
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Cash Payment drawer (with stable per-attempt idempotency key)
  const [payingId, setPayingId] = useState<string | null>(null);
  const [payingMax, setPayingMax] = useState<number | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payNotes, setPayNotes] = useState("");

  // Refund drawer
  const [showRefundForm, setShowRefundForm] = useState(
    !!refund && hasPermission(PERMISSIONS.PAYMENTS_REFUND),
  );
  const [refundPaymentId, setRefundPaymentId] = useState(refund);
  const [refundReason, setRefundReason] = useState("");

  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const canReadEnrollments = hasPermission(PERMISSIONS.ENROLLMENTS_READ);

  const selected = useQuery({
    queryKey: ["admin", "enrollments", target],
    queryFn: ({ signal }) => admissions.enrollment(target!, signal),
    enabled: !!target && canReadEnrollments,
  });
  const schedule = useQuery({
    queryKey: ["admin", "enrollments", target, "schedule"],
    queryFn: ({ signal }) => admissions.installments(target!, signal),
    enabled: !!target && canReadEnrollments,
  });
  const enrollmentsQuery = useQuery({
    queryKey: queryKeys.admin.enrollments({ page }),
    queryFn: () => listAdminEnrollments(page, 25),
    enabled: canReadEnrollments,
  });

  function invalidateFinancialQueries() {
    void refresh();
    void queryClient.invalidateQueries({ queryKey: ["admin", "enrollments"] });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.admin.dashboard(),
    });
    void queryClient.invalidateQueries({
      queryKey: ["admin", "reports", "revenue"],
    });
    void queryClient.invalidateQueries({
      queryKey: ["admin", "reports", "overdue"],
    });
    void queryClient.invalidateQueries({ queryKey: ["admin", "cohorts"] });
  }

  const payMutation = useMutation({
    mutationFn: () => {
      if (!payingId) throw new Error("No enrollment selected");
      return recordCashPayment(payingId, {
        amount: Number(payAmount),
        notes: payNotes.trim() || null,
        clientRequestId: key([payingId, Number(payAmount), payNotes.trim()]),
      });
    },
    onSuccess: () => {
      key(null);
      setPayingId(null);
      setPayingMax(null);
      setPayAmount("");
      setPayNotes("");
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
      setSuccessBanner(labels("refund"));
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

  function handleRecordPayment(e: FormEvent) {
    e.preventDefault();
    const num = Number(payAmount);
    if (!validMoney(payAmount)) {
      setErrorBanner(labels("Admission_Payment"));
      return;
    }
    if (payingMax !== null && num > payingMax) {
      setErrorBanner(labels("max") + " " + formatEGP(payingMax, locale));
      return;
    }
    setErrorBanner(null);
    if (window.confirm(labels("confirmPay") + " " + formatEGP(num, locale)))
      payMutation.mutate();
  }

  function handleRefund(e: FormEvent) {
    e.preventDefault();
    if (!refundPaymentId.trim() || !refundReason.trim()) return;
    if (window.confirm(labels("confirmRefund") + " " + refundPaymentId))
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
              <span>{labels("refund")}</span>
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

      {target && canReadEnrollments && (
        <section className={card}>
          <h2>
            {labels("enrollment")} · {target}
          </h2>
          <State q={selected} />
          <State q={schedule} />
          {selected.data && (
            <>
              <Fact label={labels("total")}>
                {cash(selected.data.totalAmount)}
              </Fact>
              <Fact label={labels("due")}>
                {cash(selected.data.outstanding)}
              </Fact>
              {schedule.data?.items.map((i) => (
                <Fact
                  key={i.id}
                  label={
                    labels("installment") +
                    " " +
                    i.sequence +
                    " · " +
                    dt(i.dueDate)
                  }
                >
                  {cash(i.paidAmount)} / {cash(i.amount)}
                </Fact>
              ))}
              {selected.data.outstanding > 0 &&
                selected.data.status !== EnrollmentStatus.Cancelled &&
                hasPermission(PERMISSIONS.PAYMENTS_WRITE) && (
                  <button
                    className={button}
                    onClick={() => {
                      setPayingId(target);
                      setPayingMax(selected.data.outstanding);
                      setPayAmount(String(selected.data.outstanding));
                      setPayNotes("");
                    }}
                  >
                    {t("recordPayment")}
                  </button>
                )}
            </>
          )}
        </section>
      )}
      {/* Create Enrollment Form */}
      {showCreateForm && hasPermission(PERMISSIONS.ENROLLMENTS_WRITE) && (
        <Calculator
          done={() => {
            setShowCreateForm(false);
            setSuccessBanner(labels("createdDirect"));
            invalidateFinancialQueries();
          }}
        />
      )}

      {/* Refund Payment Form */}
      {showRefundForm && hasPermission(PERMISSIONS.PAYMENTS_REFUND) && (
        <form
          onSubmit={handleRefund}
          className="space-y-3 rounded-xl border border-destructive/40 bg-card p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              {labels("refund")}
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
              aria-label={labels("paymentId")}
              placeholder={labels("paymentId")}
              value={refundPaymentId}
              onChange={(e) => setRefundPaymentId(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 font-mono text-sm"
            />
            <input
              type="text"
              required
              aria-label={labels("refundReason")}
              placeholder={labels("refundReason")}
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
                {refundMutation.isPending
                  ? tCommon("loading")
                  : labels("refund")}
              </span>
            </Button>
          </div>
        </form>
      )}

      {/* Cash Payment Drawer/Panel */}
      {payingId && hasPermission(PERMISSIONS.PAYMENTS_WRITE) && (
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
              aria-label={t("amountEgp")}
              placeholder={t("amountEgp")}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm tabular-nums"
            />
            <input
              type="text"
              aria-label={t("notes")}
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
                <tr
                  key={enr.id}
                  style={
                    target === enr.id
                      ? { outline: "2px solid var(--eleven-mint)" }
                      : undefined
                  }
                  className="hover:bg-muted/20"
                >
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
                            setErrorBanner(null);
                          }}
                        >
                          <Banknote className="h-3.5 w-3.5" />
                          <span>{t("recordPayment")}</span>
                        </Button>
                      </PermissionGate>
                      <PermissionGate
                        permission={PERMISSIONS.ENROLLMENTS_WRITE}
                      >
                        <select
                          aria-label={t("statusAction")}
                          disabled={statusMutation.isPending}
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value !== "") {
                              statusMutation.mutate({
                                id: enr.id,
                                action: Number(
                                  e.target.value,
                                ) as EnrollmentAction,
                              });
                              e.target.value = "";
                            }
                          }}
                          className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
                        >
                          <option value="">{t("statusAction")}</option>
                          {enr.status === EnrollmentStatus.Suspended && (
                            <option value={EnrollmentAction.Reactivate}>
                              {labels("reactivate")}
                            </option>
                          )}
                          {enr.status === EnrollmentStatus.Active && (
                            <option value={EnrollmentAction.Suspend}>
                              {labels("suspendStatus")}
                            </option>
                          )}
                          {enr.status !== EnrollmentStatus.Completed && (
                            <option value={EnrollmentAction.Complete}>
                              {labels("completeStatus")}
                            </option>
                          )}
                          {enr.status !== EnrollmentStatus.Cancelled && (
                            <option value={EnrollmentAction.Cancel}>
                              {labels("cancelStatus")}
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
