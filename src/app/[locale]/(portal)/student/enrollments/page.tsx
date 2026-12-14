"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, ChevronUp } from "lucide-react";
import { queryKeys } from "@/lib/api/query-keys";
import {
  getMyEnrollmentInstallments,
  getMyEnrollments,
} from "@/lib/api/endpoints/student";
import { formatEGP } from "@/lib/format/currency";
import { formatCairoDate } from "@/lib/format/datetime";
import { InstallmentStatus } from "@/types/enums";

function InstallmentsTable({ enrollmentId }: { enrollmentId: string }) {
  const t = useTranslations("student");
  const locale = useLocale();

  const query = useQuery({
    queryKey: queryKeys.student.installments(enrollmentId),
    queryFn: () => getMyEnrollmentInstallments(enrollmentId),
  });

  if (query.isLoading) {
    return (
      <div className="mt-4 h-24 animate-pulse rounded-lg bg-muted/50" />
    );
  }

  if (query.isError) {
    return (
      <div
        role="alert"
        className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
      >
        {t("noPayments")}
      </div>
    );
  }

  const data = query.data;
  if (!data?.installments?.length) {
    return (
      <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
        —
      </p>
    );
  }

  return (
    <div className="mt-4 space-y-3 border-t border-border pt-4">
      {data.balance.overdueAmount > 0 && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-semibold text-destructive tabular-nums">
          {t("overdueAmount")}: {formatEGP(data.balance.overdueAmount, locale)} (
          {data.balance.overdueCount})
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-start text-xs">
          <thead className="border-b border-border text-muted-foreground">
            <tr>
              <th className="py-2 text-start">{t("installmentSeq")}</th>
              <th className="py-2 text-start">{t("dueDate")}</th>
              <th className="py-2 text-start">{t("amount")}</th>
              <th className="py-2 text-start">{t("paidAmount")}</th>
              <th className="py-2 text-start">{t("remainingAmount")}</th>
              <th className="py-2 text-end">{t("status")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.installments.map((inst) => {
              const isOverdue =
                inst.effectiveStatus === InstallmentStatus.Overdue;
              const isPaid = inst.effectiveStatus === InstallmentStatus.Paid;
              return (
                <tr
                  key={inst.id}
                  className={isOverdue ? "bg-destructive/5" : undefined}
                >
                  <td className="py-2.5 font-mono tabular-nums">
                    #{inst.sequence}
                  </td>
                  <td className="py-2.5 tabular-nums">
                    {formatCairoDate(inst.dueDate, locale)}
                  </td>
                  <td className="py-2.5 tabular-nums">
                    {formatEGP(inst.amount, locale)}
                  </td>
                  <td className="py-2.5 tabular-nums">
                    {formatEGP(inst.paidAmount, locale)}
                  </td>
                  <td className="py-2.5 font-semibold tabular-nums">
                    {formatEGP(inst.remaining, locale)}
                  </td>
                  <td className="py-2.5 text-end">
                    <span
                      className={`inline-block rounded px-2 py-0.5 font-semibold ${
                        isPaid
                          ? "bg-eleven-emerald/15 text-eleven-emerald"
                          : isOverdue
                            ? "bg-destructive/15 text-destructive"
                            : "bg-eleven-gold/15 text-eleven-gold"
                      }`}
                    >
                      {t(`installmentStatuses.${inst.effectiveStatus}`)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function StudentEnrollmentsPage() {
  const t = useTranslations("student");
  const locale = useLocale();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const enrollmentsQuery = useQuery({
    queryKey: queryKeys.student.enrollments(),
    queryFn: getMyEnrollments,
  });

  const items = enrollmentsQuery.data ?? [];

  return (
    <div className="space-y-5 text-start">
      <h1 className="text-2xl font-bold text-foreground">
        {t("enrollmentsTitle")}
      </h1>

      {enrollmentsQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-xl border border-border bg-card"
            />
          ))}
        </div>
      ) : items.length > 0 ? (
        <div className="space-y-4">
          {items.map((enr) => {
            const isOpen = expandedId === enr.id;
            return (
              <div
                key={enr.id}
                className="rounded-xl border border-border bg-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-eleven-emerald">
                        {enr.cohortCode || enr.cohortId.slice(0, 8)}
                      </span>
                      <span className="rounded bg-muted px-2 py-0.5 text-xs font-semibold">
                        {t(`enrollmentStatuses.${enr.status}`)}
                      </span>
                    </div>
                    {enr.planName && (
                      <p className="mt-1 text-sm font-medium text-foreground">
                        {enr.planName}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-5 text-xs tabular-nums">
                    <div>
                      <p className="text-muted-foreground">{t("totalAmount")}</p>
                      <p className="font-bold text-foreground">
                        {formatEGP(enr.totalAmount, locale)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">{t("paidAmount")}</p>
                      <p className="font-bold text-eleven-emerald">
                        {formatEGP(enr.paidAmount, locale)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">
                        {t("remainingAmount")}
                      </p>
                      <p className="font-bold text-foreground">
                        {formatEGP(enr.outstanding, locale)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : enr.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:border-eleven-emerald cursor-pointer"
                    >
                      <span>{t("installments")}</span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {isOpen && <InstallmentsTable enrollmentId={enr.id} />}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          {t("noEnrollmentsTitle")}
        </div>
      )}
    </div>
  );
}
