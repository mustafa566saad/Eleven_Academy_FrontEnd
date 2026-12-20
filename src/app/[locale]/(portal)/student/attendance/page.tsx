"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { queryKeys } from "@/lib/api/query-keys";
import {
  getMyCohortAttendance,
  getMyEnrollments,
} from "@/lib/api/endpoints/student";
import { formatCairoDateTime } from "@/lib/format/datetime";
import { AttendanceStatus } from "@/types/enums";

export default function StudentAttendancePage() {
  const t = useTranslations("student.attendance");
  const tAtt = useTranslations("instructor.attendance");
  const tTable = useTranslations("common.table");
  const locale = useLocale();
  const [selectedCohortId, setSelectedCohortId] = useState<string>("");

  const enrollmentsQuery = useQuery({
    queryKey: queryKeys.student.enrollments(),
    queryFn: getMyEnrollments,
  });

  const enrollments = enrollmentsQuery.data ?? [];
  const activeCohortId = selectedCohortId || enrollments[0]?.cohortId || "";

  const attendanceQuery = useQuery({
    queryKey: queryKeys.student.cohortAttendance(activeCohortId),
    queryFn: () => getMyCohortAttendance(activeCohortId),
    enabled: Boolean(activeCohortId),
  });

  const summary = attendanceQuery.data?.summary;

  return (
    <div className="space-y-5 text-start">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>

        {enrollments.length > 0 && (
          <div className="flex items-center gap-2">
            <label
              htmlFor="att-cohort"
              className="text-xs font-medium text-muted-foreground"
            >
              {t("selectCohort")}
            </label>
            <select
              id="att-cohort"
              value={activeCohortId}
              onChange={(e) => setSelectedCohortId(e.target.value)}
              className="h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium"
            >
              {enrollments.map((enr) => (
                <option key={enr.cohortId} value={enr.cohortId}>
                  {enr.cohortCode || enr.cohortId.slice(0, 8)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {summary && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl border border-border bg-card p-3.5">
            <p className="text-xs text-muted-foreground">{t("attendanceRate")}</p>
            <p className="mt-1 text-xl font-extrabold text-eleven-emerald tabular-nums">
              {summary.percentage !== null
                ? `${summary.percentage.toFixed(1)}%`
                : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3.5">
            <p className="text-xs text-muted-foreground">
              {tAtt("statuses.0")}
            </p>
            <p className="mt-1 text-xl font-bold text-eleven-amber tabular-nums">
              {summary.present}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3.5">
            <p className="text-xs text-muted-foreground">
              {tAtt("statuses.2")}
            </p>
            <p className="mt-1 text-xl font-bold text-eleven-gold tabular-nums">
              {summary.late}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3.5">
            <p className="text-xs text-muted-foreground">
              {tAtt("statuses.1")}
            </p>
            <p className="mt-1 text-xl font-bold text-destructive tabular-nums">
              {summary.absent}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3.5">
            <p className="text-xs text-muted-foreground">
              {tAtt("statuses.3")}
            </p>
            <p className="mt-1 text-xl font-bold text-track-ai tabular-nums">
              {summary.excused}
            </p>
          </div>
        </div>
      )}

      {attendanceQuery.isLoading ? (
        <div className="h-40 animate-pulse rounded-xl border border-border bg-card" />
      ) : attendanceQuery.data?.items?.length ? (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-start">{t("session")}</th>
                <th className="px-4 py-3 text-start">{t("date")}</th>
                <th className="px-4 py-3 text-end">{tTable("status")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {attendanceQuery.data.items.map((item) => (
                <tr key={item.sessionId} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium text-foreground">
                    {item.sessionTitle}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                    {formatCairoDateTime(item.startsAt, locale)}
                  </td>
                  <td className="px-4 py-3 text-end">
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${
                        item.status === AttendanceStatus.Present
                          ? "bg-eleven-emerald/15 text-eleven-emerald"
                          : item.status === AttendanceStatus.Absent
                            ? "bg-destructive/15 text-destructive"
                            : item.status === AttendanceStatus.Late
                              ? "bg-eleven-gold/15 text-eleven-gold"
                              : "bg-track-ai/15 text-track-ai"
                      }`}
                    >
                      {tAtt(`statuses.${item.status}`)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          {t("noRecords")}
        </div>
      )}
    </div>
  );
}
