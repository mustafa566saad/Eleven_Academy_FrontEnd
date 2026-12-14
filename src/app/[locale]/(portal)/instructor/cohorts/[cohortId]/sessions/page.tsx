"use client";

import { useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { CheckCheck, Clock, Lock, Save, Search } from "lucide-react";
import { queryKeys } from "@/lib/api/query-keys";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS } from "@/lib/auth/rbac";
import { listCohortSessions } from "@/lib/api/endpoints/admin";
import {
  bulkMarkSessionAttendance,
  getSessionAttendanceRoster,
  updateSingleAttendance,
} from "@/lib/api/endpoints/instructor";
import { formatApiError } from "@/lib/api/errors";
import { formatCairoDateTime } from "@/lib/format/datetime";
import { AttendanceStatus } from "@/types/enums";
import { Button } from "@/components/ui/button";

interface DraftRow {
  studentId: string;
  studentName: string;
  recordId: string | null;
  status: AttendanceStatus;
  notes: string;
}

export default function InstructorSessionAttendancePage() {
  const { cohortId } = useParams<{ cohortId: string }>();
  const t = useTranslations("instructor.attendance");
  const tCommon = useTranslations("common");
  const tTable = useTranslations("common.table");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();
  const canListSessions = hasPermission(PERMISSIONS.SESSIONS_READ);

  const [sessionIdInput, setSessionIdInput] = useState("");
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [draftOverrides, setDraftOverrides] = useState<
    Record<string, { status: AttendanceStatus; notes: string }>
  >({});
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const sessionsListQuery = useQuery({
    queryKey: ["instructor", "cohorts", cohortId, "sessions-picker"],
    queryFn: () => listCohortSessions(cohortId),
    enabled: Boolean(cohortId) && canListSessions,
  });

  const rosterQuery = useQuery({
    queryKey: queryKeys.instructor.sessionAttendance(activeSessionId ?? ""),
    queryFn: () => getSessionAttendanceRoster(activeSessionId!),
    enabled: Boolean(activeSessionId),
  });

  const rows: DraftRow[] = (rosterQuery.data?.items ?? []).map((item) => {
    const override = draftOverrides[item.studentId];
    return {
      studentId: item.studentId,
      studentName: item.studentName ?? item.studentId,
      recordId: item.recordId,
      status: override ? override.status : item.status,
      notes: override ? override.notes : (item.notes ?? ""),
    };
  });

  const bulkMutation = useMutation({
    mutationFn: () => {
      if (!activeSessionId) throw new Error("No session loaded");
      return bulkMarkSessionAttendance(activeSessionId, {
        entries: rows.map((r) => ({
          studentId: r.studentId,
          status: r.status,
          notes: r.notes.trim() || null,
        })),
      });
    },
    onSuccess: (res) => {
      setErrorBanner(null);
      setFeedbackBanner(
        t("bulkSaved", {
          created: res.created,
          updated: res.updated,
          unchanged: res.unchanged,
        })
      );
      setDraftOverrides({});
      void queryClient.invalidateQueries({
        queryKey: queryKeys.instructor.sessionAttendance(activeSessionId ?? ""),
      });
    },
    onError: (err) => {
      setFeedbackBanner(null);
      setErrorBanner(formatApiError(err, tCommon("error")));
    },
  });

  const singleMutation = useMutation({
    mutationFn: (row: DraftRow) => {
      if (!row.recordId) throw new Error("Record does not exist yet");
      return updateSingleAttendance(row.recordId, {
        status: row.status,
        notes: row.notes.trim() || null,
      });
    },
    onSuccess: () => {
      setErrorBanner(null);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.instructor.sessionAttendance(activeSessionId ?? ""),
      });
    },
    onError: (err) => {
      setErrorBanner(formatApiError(err, tCommon("error")));
    },
  });

  function handleLoadRoster(e: FormEvent) {
    e.preventDefault();
    const cleaned = sessionIdInput.trim();
    if (!cleaned) return;
    setFeedbackBanner(null);
    setErrorBanner(null);
    setDraftOverrides({});
    setActiveSessionId(cleaned);
  }

  function updateRow(
    studentId: string,
    patch: Partial<{ status: AttendanceStatus; notes: string }>
  ) {
    const existing = rows.find((r) => r.studentId === studentId);
    if (!existing) return;
    setDraftOverrides((prev) => ({
      ...prev,
      [studentId]: {
        status: patch.status ?? existing.status,
        notes: patch.notes ?? existing.notes,
      },
    }));
  }

  function markAllPresent() {
    const next: Record<string, { status: AttendanceStatus; notes: string }> = {};
    for (const r of rows) {
      next[r.studentId] = { status: AttendanceStatus.Present, notes: r.notes };
    }
    setDraftOverrides(next);
  }

  const canMark = rosterQuery.data?.canMark ?? false;

  return (
    <div className="space-y-5 text-start">
      <div>
        <h1 className="text-xl font-bold text-foreground">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      {/* Load Session Form (Session picker when permitted + manual UUID fallback) */}
      <form
        onSubmit={handleLoadRoster}
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-end"
      >
        {sessionsListQuery.data && sessionsListQuery.data.length > 0 && (
          <div className="flex-1">
            <label
              htmlFor="session-select"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              {t("sessionIdLabel")}
            </label>
            <select
              id="session-select"
              value={activeSessionId ?? ""}
              onChange={(e) => {
                const id = e.target.value;
                setSessionIdInput(id);
                setFeedbackBanner(null);
                setErrorBanner(null);
                setDraftOverrides({});
                setActiveSessionId(id || null);
              }}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="">—</option>
              {sessionsListQuery.data.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({formatCairoDateTime(s.startsAt, locale)})
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="flex-1">
          <label
            htmlFor="session-id-input"
            className="mb-1.5 block text-xs font-medium text-foreground"
          >
            {t("sessionIdLabel")}
          </label>
          <input
            id="session-id-input"
            type="text"
            dir="ltr"
            value={sessionIdInput}
            onChange={(e) => setSessionIdInput(e.target.value)}
            placeholder="00000000-0000-0000-0000-000000000000"
            className="h-10 w-full rounded-lg border border-input bg-background px-3 font-mono text-sm"
          />
        </div>
        <Button type="submit" variant="primary" className="h-10">
          <Search className="h-4 w-4" aria-hidden="true" />
          <span>{t("loadRoster")}</span>
        </Button>
      </form>

      {errorBanner && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {errorBanner}
        </div>
      )}

      {feedbackBanner && (
        <div className="rounded-lg border border-eleven-emerald/40 bg-eleven-emerald/10 px-4 py-3 text-sm text-eleven-emerald">
          {feedbackBanner}
        </div>
      )}

      {rosterQuery.isLoading && (
        <div className="h-48 animate-pulse rounded-xl border border-border bg-card" />
      )}

      {rosterQuery.isError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          {formatApiError(rosterQuery.error, tCommon("error"))}
        </div>
      )}

      {rosterQuery.data && (
        <div className="space-y-4">
          {/* Marking Window Banner & Bulk Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
            <div className="flex items-center gap-2 text-sm">
              {canMark ? (
                <>
                  <Clock
                    className="h-4 w-4 text-eleven-emerald"
                    aria-hidden="true"
                  />
                  <span className="font-medium text-foreground">
                    {t("windowOpen")}:{" "}
                    {rosterQuery.data.windowClosesAt
                      ? formatCairoDateTime(
                          rosterQuery.data.windowClosesAt,
                          locale
                        )
                      : "—"}
                  </span>
                </>
              ) : (
                <>
                  <Lock
                    className="h-4 w-4 text-destructive"
                    aria-hidden="true"
                  />
                  <span className="font-medium text-destructive">
                    {t("windowClosed")}
                  </span>
                </>
              )}
            </div>

            {canMark && rows.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={markAllPresent}
                >
                  <CheckCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{t("markAllPresent")}</span>
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={bulkMutation.isPending}
                  onClick={() => bulkMutation.mutate()}
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {bulkMutation.isPending
                      ? tCommon("loading")
                      : t("saveBulk")}
                  </span>
                </Button>
              </div>
            )}
          </div>

          {/* Roster Table */}
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-start">{tTable("student")}</th>
                  <th className="px-4 py-3 text-start">{tTable("status")}</th>
                  <th className="px-4 py-3 text-start">{tTable("notes")}</th>
                  <th className="px-4 py-3 text-end">{t("saveRow")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => (
                  <tr key={row.studentId} className="hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium text-foreground">
                      {row.studentName}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        disabled={!canMark}
                        value={row.status}
                        onChange={(e) =>
                          updateRow(row.studentId, {
                            status: Number(e.target.value) as AttendanceStatus,
                          })
                        }
                        className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs font-medium"
                      >
                        <option value={AttendanceStatus.Present}>
                          {t("statuses.0")}
                        </option>
                        <option value={AttendanceStatus.Absent}>
                          {t("statuses.1")}
                        </option>
                        <option value={AttendanceStatus.Late}>
                          {t("statuses.2")}
                        </option>
                        <option value={AttendanceStatus.Excused}>
                          {t("statuses.3")}
                        </option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        disabled={!canMark}
                        value={row.notes}
                        onChange={(e) =>
                          updateRow(row.studentId, { notes: e.target.value })
                        }
                        placeholder={t("notesPlaceholder")}
                        className="h-9 w-full min-w-[160px] rounded-lg border border-input bg-background px-2.5 text-xs"
                      />
                    </td>
                    <td className="px-4 py-3 text-end">
                      {row.recordId && canMark && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={singleMutation.isPending}
                          onClick={() => singleMutation.mutate(row)}
                        >
                          {t("saveRow")}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
