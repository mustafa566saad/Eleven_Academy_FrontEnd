"use client";

import { accent } from "@/components/shared/accent-text";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  FileText,
  Wallet,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { isRtlLocale } from "@/i18n/routing";
import { useAuth } from "@/lib/auth/auth-context";
import { queryKeys } from "@/lib/api/query-keys";
import {
  getMyEnrollments,
  getMyNotifications,
} from "@/lib/api/endpoints/student";
import { formatEGP } from "@/lib/format/currency";
import { formatCairoDate } from "@/lib/format/datetime";
import { EnrollmentStatus } from "@/types/enums";

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const t = useTranslations("student");
  const locale = useLocale();
  const rtl = isRtlLocale(locale);
  const ArrowIcon = rtl ? ArrowLeft : ArrowRight;

  const enrollmentsQuery = useQuery({
    queryKey: queryKeys.student.enrollments(),
    queryFn: getMyEnrollments,
  });

  const notificationsQuery = useQuery({
    queryKey: queryKeys.student.notifications({ isRead: false, page: 1 }),
    queryFn: () => getMyNotifications({ isRead: false, page: 1, pageSize: 5 }),
  });

  const enrollments = enrollmentsQuery.data ?? [];
  const activeCount = enrollments.filter(
    (e) => e.status === EnrollmentStatus.Active
  ).length;
  const totalOutstanding = enrollments.reduce(
    (acc, e) => acc + (e.outstanding || 0),
    0
  );
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;

  return (
    <div className="space-y-6 text-start">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          {t.rich("welcome", { accent, name: user?.firstName || "Student" })}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("dashboardSubtitle")}
        </p>
      </div>

      {/* KPI Strip (Density 8/10) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">{t("activeEnrollments")}</span>
            <BookOpen className="h-4 w-4 text-eleven-emerald" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-eleven-amber tabular-nums">
            {activeCount}
          </p>
        </div>

        <Link
          href="/student/enrollments"
          className="rounded-xl border border-border bg-card p-4 transition hover:border-eleven-emerald"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">{t("outstandingBalance")}</span>
            <Wallet
              className={`h-4 w-4 ${totalOutstanding > 0 ? "text-eleven-gold" : "text-eleven-emerald"}`}
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-eleven-amber tabular-nums">
            {formatEGP(totalOutstanding, locale)}
          </p>
        </Link>

        <Link
          href="/student/notifications"
          className="rounded-xl border border-border bg-card p-4 transition hover:border-eleven-emerald"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">{t("unreadNotifications")}</span>
            <Bell className="h-4 w-4 text-track-ai" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-eleven-amber tabular-nums">
            {unreadCount}
          </p>
        </Link>
      </div>

      {/* Enrolled Cohorts */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-foreground">
          {t("activeEnrollments")}
        </h2>

        {enrollmentsQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-40 animate-pulse rounded-xl border border-border bg-card"
              />
            ))}
          </div>
        ) : enrollments.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {enrollments.map((enrollment) => {
              const paidPercent =
                enrollment.totalAmount > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (enrollment.paidAmount / enrollment.totalAmount) * 100
                      )
                    )
                  : 100;

              return (
                <div
                  key={enrollment.id}
                  className="flex flex-col justify-between rounded-xl border border-border bg-card p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-eleven-emerald">
                        {enrollment.cohortCode || enrollment.cohortId.slice(0, 8)}
                      </span>
                      <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">
                        {t(`enrollmentStatuses.${enrollment.status}`)}
                      </span>
                    </div>

                    {enrollment.planName && (
                      <p className="mt-1 text-sm font-medium text-foreground">
                        {enrollment.planName}
                      </p>
                    )}

                    <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                      {formatCairoDate(enrollment.enrolledAt, locale)}
                    </p>

                    {/* Payment Progress Bar */}
                    <div className="mt-4">
                      <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
                        <span>
                          {t("paidAmount")}:{" "}
                          {formatEGP(enrollment.paidAmount, locale)}
                        </span>
                        <span>
                          {t("totalAmount")}:{" "}
                          {formatEGP(enrollment.totalAmount, locale)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-eleven-emerald transition-all"
                          style={{ width: `${paidPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    <Link
                      href={`/student/cohorts/${enrollment.cohortId}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-eleven-emerald px-3.5 text-xs font-bold text-white transition hover:bg-eleven-emerald/90"
                    >
                      <span>{t("openCohortWorkspace")}</span>
                      <ArrowIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      href={`/student/cohorts/${enrollment.cohortId}/assignments`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:border-eleven-emerald"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t("viewAssignments")}</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <h3 className="text-base font-bold text-foreground">
              {t("noEnrollmentsTitle")}
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              {t("noEnrollmentsDesc")}
            </p>
            <div className="mt-5">
              <Link
                href="/courses"
                className="inline-flex h-10 items-center rounded-lg bg-eleven-emerald px-5 text-sm font-bold text-white"
              >
                {t("browseCourses")}
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
