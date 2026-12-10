"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Banknote, X } from "lucide-react";
import { queryKeys } from "@/lib/api/query-keys";
import {
  changeEnrollmentStatus,
  listAdminEnrollments,
  recordCashPayment,
} from "@/lib/api/endpoints/admin";
import { isApiRequestError } from "@/lib/api/errors";
import { formatEGP } from "@/lib/format/currency";
import { PERMISSIONS } from "@/lib/auth/rbac";
import { EnrollmentAction } from "@/types/enums";
import { PermissionGate } from "@/components/shared/permission-gate";
import { Button } from "@/components/ui/button";

export default function AdminEnrollmentsPage() {
  const t = useTranslations("admin.enrollments");
  const tStudent = useTranslations("student");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const queryClient = useQueryClient();

  const [payingId, setPayingId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const enrollmentsQuery = useQuery({
    queryKey: queryKeys.admin.enrollments({ page: 1 }),
    queryFn: () => listAdminEnrollments(1, 30),
  });

  const payMutation = useMutation({
    mutationFn: () => {
      if (!payingId) throw new Error("No enrollment selected");
      return recordCashPayment(payingId, {
        amount: Number(payAmount),
        notes: payNotes.trim() || null,
        clientRequestId:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : String(Date.now()),
      });
    },
    onSuccess: () => {
      setPayingId(null);
      setPayAmount("");
      setPayNotes("");
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "enrollments"] });
    },
    onError: (err) =>
      setErrorBanner(isApiRequestError(err) ? err.message : tCommon("error")),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: EnrollmentAction }) =>
      changeEnrollmentStatus(id, { action }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "enrollments"] });
    },
    onError: (err) =>
      setErrorBanner(isApiRequestError(err) ? err.message : tCommon("error")),
  });

  function handleRecordPayment(e: FormEvent) {
    e.preventDefault();
    if (!payAmount || Number(payAmount) <= 0) return;
    payMutation.mutate();
  }

  return (
    <div className="space-y-5 text-start">
      <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>

      {errorBanner && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {errorBanner}
        </div>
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
              onClick={() => setPayingId(null)}
              className="rounded p-1 text-muted-foreground hover:bg-muted cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="number"
              min={1}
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
              <span>{t("recordPayment")}</span>
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-start">Student</th>
              <th className="px-4 py-3 text-start">Cohort</th>
              <th className="px-4 py-3 text-start">Paid / Total</th>
              <th className="px-4 py-3 text-start">Status</th>
              <th className="px-4 py-3 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {(enrollmentsQuery.data?.items ?? []).map((enr) => (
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
                        onClick={() => {
                          setPayingId(enr.id);
                          setPayAmount(
                            enr.outstanding > 0 ? String(enr.outstanding) : ""
                          );
                        }}
                      >
                        <Banknote className="h-3.5 w-3.5" />
                        <span>{t("recordPayment")}</span>
                      </Button>
                    </PermissionGate>
                    <PermissionGate permission={PERMISSIONS.ENROLLMENTS_WRITE}>
                      <select
                        aria-label={t("statusAction")}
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
                        <option value={EnrollmentAction.Activate}>Activate</option>
                        <option value={EnrollmentAction.Suspend}>Suspend</option>
                        <option value={EnrollmentAction.Complete}>Complete</option>
                        <option value={EnrollmentAction.Cancel}>Cancel</option>
                      </select>
                    </PermissionGate>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
