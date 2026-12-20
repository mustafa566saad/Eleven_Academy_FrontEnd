"use client";

import { AccentText } from "@/components/shared/accent-text";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertTriangle,
  BookOpen,
  DollarSign,
  Users,
  Wallet,
} from "lucide-react";
import { queryKeys } from "@/lib/api/query-keys";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS } from "@/lib/auth/rbac";
import {
  getAdminDashboard,
  getOverdueReport,
  getRevenueReport,
} from "@/lib/api/endpoints/admin";
import { formatEGP } from "@/lib/format/currency";
import { formatCairoDate } from "@/lib/format/datetime";
import { PaginationBar } from "@/components/shared/pagination-bar";

export default function AdminDashboardPage() {
  const t = useTranslations("admin.dashboard");
  const tTable = useTranslations("common.table");
  const locale = useLocale();
  const { hasPermission } = useAuth();
  const canReadReports = hasPermission(PERMISSIONS.REPORTS_READ);
  const [overduePage, setOverduePage] = useState(1);

  const dashQuery = useQuery({
    queryKey: queryKeys.admin.dashboard(),
    queryFn: getAdminDashboard,
    enabled: canReadReports,
  });

  const revenueQuery = useQuery({
    queryKey: ["admin", "reports", "revenue"],
    queryFn: () => getRevenueReport({ groupBy: "month" }),
    enabled: canReadReports,
  });

  const overdueQuery = useQuery({
    queryKey: ["admin", "reports", "overdue", overduePage],
    queryFn: () => getOverdueReport(overduePage, 10),
    enabled: canReadReports,
  });

  const data = dashQuery.data;

  return (
    <div className="space-y-6 text-start">
      <h1 className="text-2xl font-bold text-foreground"><AccentText text={t("title")} phrase={t("titleAccent")} /></h1>

      {/* 5-Card KPI Strip (Density 8/10) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t("activeStudents")}</span>
            <Users className="h-4 w-4 text-eleven-emerald" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-eleven-amber tabular-nums">
            {data?.activeStudentCount ?? "—"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t("activeEnrollments")}</span>
            <BookOpen className="h-4 w-4 text-track-ai" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-eleven-amber tabular-nums">
            {data?.activeEnrollmentCount ?? "—"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t("revenueCollected")}</span>
            <DollarSign
              className="h-4 w-4 text-eleven-emerald"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-xl font-extrabold text-eleven-emerald tabular-nums">
            {data ? formatEGP(data.totalRevenueCollected, locale) : "—"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t("outstandingBalance")}</span>
            <Wallet className="h-4 w-4 text-eleven-gold" aria-hidden="true" />
          </div>
          <p className="mt-2 text-xl font-extrabold text-eleven-amber tabular-nums">
            {data ? formatEGP(data.outstandingBalance, locale) : "—"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t("overdueInstallments")}</span>
            <AlertTriangle
              className="h-4 w-4 text-destructive"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-destructive tabular-nums">
            {data?.overdueInstallmentCount ?? "—"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Cohort Fill Rates */}
        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-base font-bold text-foreground">
            {t("fillRates")}
          </h2>
          <div className="mt-4 space-y-3">
            {(data?.cohortFillRates ?? []).map((item) => {
              const pct = Math.min(100, item.fillRatePercentage ?? 0);
              return (
                <div key={item.cohortId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">
                      <span className="font-mono text-eleven-emerald">
                        {item.cohortCode}
                      </span>{" "}
                      — {item.courseTitle}
                    </span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {item.enrolledCount}
                      {item.capacity ? `/${item.capacity}` : ""} ({pct.toFixed(0)}
                      %)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-eleven-emerald"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Monthly Revenue Periods */}
        <section className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              {t("revenuePeriods")}
            </h2>
            {revenueQuery.data && (
              <span className="font-mono text-xs font-bold text-eleven-emerald tabular-nums">
                {formatEGP(revenueQuery.data.totalRevenue, locale)}
              </span>
            )}
          </div>
          <div className="mt-4 space-y-2">
            {(revenueQuery.data?.periods ?? []).map((p) => (
              <div
                key={p.periodKey}
                className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2 text-xs tabular-nums"
              >
                <span className="font-mono font-semibold text-foreground">
                  {p.periodKey}
                </span>
                <span className="text-muted-foreground">
                  {p.paymentCount} payments
                </span>
                <span className="font-bold text-eleven-emerald">
                  {formatEGP(p.revenue, locale)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Overdue Installments Queue */}
      <section className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-foreground">
            {t("overdueQueue")}
          </h2>
          {overdueQuery.data && (
            <span className="font-mono text-xs font-bold text-destructive tabular-nums">
              {formatEGP(overdueQuery.data.totalOverdueAmount, locale)} (
              {overdueQuery.data.totalCount})
            </span>
          )}
        </div>

        {overdueQuery.data?.items?.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="py-2 text-start">{tTable("student")}</th>
                  <th className="py-2 text-start">{tTable("cohort")}</th>
                  <th className="py-2 text-start">{tTable("dueDate")}</th>
                  <th className="py-2 text-start">{tTable("daysOverdue")}</th>
                  <th className="py-2 text-end">{tTable("remaining")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {overdueQuery.data.items.map((item) => (
                  <tr key={item.installmentId} className="bg-destructive/5">
                    <td className="py-2.5 font-medium text-foreground">
                      {item.studentName}
                      <span className="block text-[11px] text-muted-foreground">
                        {item.studentPhone || item.studentEmail}
                      </span>
                    </td>
                    <td className="py-2.5 font-mono">{item.cohortCode}</td>
                    <td className="py-2.5 tabular-nums">
                      {formatCairoDate(item.dueDate, locale)}
                    </td>
                    <td className="py-2.5 font-bold text-destructive tabular-nums">
                      {item.daysOverdue}d
                    </td>
                    <td className="py-2.5 text-end font-bold tabular-nums">
                      {formatEGP(item.remainingAmount, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {overdueQuery.data && overdueQuery.data.totalCount > 10 && (
              <PaginationBar
                page={overdueQuery.data.page}
                totalPages={Math.ceil(
                  overdueQuery.data.totalCount / overdueQuery.data.pageSize
                )}
                hasPreviousPage={overdueQuery.data.page > 1}
                hasNextPage={
                  overdueQuery.data.page * overdueQuery.data.pageSize <
                  overdueQuery.data.totalCount
                }
                onPageChange={setOverduePage}
              />
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
