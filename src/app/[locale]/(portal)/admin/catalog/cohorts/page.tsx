"use client";

import { Trial } from "@/components/admissions/trial";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Plus, Trash2, X } from "lucide-react";
import { queryKeys } from "@/lib/api/query-keys";
import {
  createAdminCohort,
  createCohortSession,
  deleteAdminCohort,
  deleteAdminSession,
  listAdminCohorts,
  listAdminCourses,
  listCohortSessions,
} from "@/lib/api/endpoints/admin";
import { formatApiError } from "@/lib/api/errors";
import { formatCairoDate, formatCairoDateTime } from "@/lib/format/datetime";
import { PERMISSIONS } from "@/lib/auth/rbac";
import { CohortStatus, SessionType } from "@/types/enums";
import { PermissionGate } from "@/components/shared/permission-gate";
import { Button } from "@/components/ui/button";

export default function AdminCohortsPage() {
  const t = useTranslations("admin.catalog");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const queryClient = useQueryClient();

  const [selectedCohortId, setSelectedCohortId] = useState<string | null>(null);
  const [showCohortForm, setShowCohortForm] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Cohort form
  const [courseId, setCourseId] = useState("");
  const [code, setCode] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [capacity, setCapacity] = useState("10");

  // Session form
  const [sessionTitle, setSessionTitle] = useState("");
  const [sessionType, setSessionType] = useState<SessionType>(
    SessionType.InPerson,
  );
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [room, setRoom] = useState("");
  const [meetingLink, setMeetingLink] = useState("");

  const cohortsQuery = useQuery({
    queryKey: queryKeys.admin.cohorts({ page: 1 }),
    queryFn: () => listAdminCohorts(1, 50),
  });

  const coursesQuery = useQuery({
    queryKey: queryKeys.admin.courses({ page: 1 }),
    queryFn: () => listAdminCourses(1, 50),
  });

  const sessionsQuery = useQuery({
    queryKey: ["admin", "cohort-sessions", selectedCohortId],
    queryFn: () => listCohortSessions(selectedCohortId!),
    enabled: Boolean(selectedCohortId),
  });

  const createCohortMutation = useMutation({
    mutationFn: () => {
      const cap = capacity.trim() ? Number(capacity) : null;
      return createAdminCohort({
        courseId,
        code: code.trim(),
        startDate,
        endDate,
        capacity: cap,
        status: CohortStatus.Open,
      });
    },
    onSuccess: () => {
      setShowCohortForm(false);
      setCode("");
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "cohorts"] });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.admin.dashboard(),
      });
      void queryClient.invalidateQueries({
        queryKey: ["instructor", "available-cohorts"],
      });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const deleteCohortMutation = useMutation({
    mutationFn: (id: string) => deleteAdminCohort(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "cohorts"] });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.admin.dashboard(),
      });
      void queryClient.invalidateQueries({
        queryKey: ["instructor", "available-cohorts"],
      });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const createSessionMutation = useMutation({
    mutationFn: () =>
      createCohortSession(selectedCohortId!, {
        title: sessionTitle.trim(),
        type: sessionType,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
        room: room.trim() || null,
        meetingLink: meetingLink.trim() || null,
      }),
    onSuccess: () => {
      setSessionTitle("");
      setRoom("");
      setMeetingLink("");
      setErrorBanner(null);
      void queryClient.invalidateQueries({
        queryKey: ["admin", "cohort-sessions", selectedCohortId],
      });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const deleteSessionMutation = useMutation({
    mutationFn: (id: string) => deleteAdminSession(id),
    onSuccess: () => {
      setErrorBanner(null);
      void queryClient.invalidateQueries({
        queryKey: ["admin", "cohort-sessions", selectedCohortId],
      });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  function handleCreateCohort(e: FormEvent) {
    e.preventDefault();
    if (!courseId || !code.trim() || !startDate || !endDate) return;
    if (endDate < startDate) {
      setErrorBanner("Cohort end date must be on or after the start date.");
      return;
    }
    if (
      capacity.trim() &&
      (!Number.isInteger(Number(capacity)) || Number(capacity) < 1)
    ) {
      setErrorBanner(
        "Capacity must be a positive integer or left blank for unlimited.",
      );
      return;
    }
    setErrorBanner(null);
    createCohortMutation.mutate();
  }

  function handleCreateSession(e: FormEvent) {
    e.preventDefault();
    if (!selectedCohortId || !sessionTitle.trim() || !startsAt || !endsAt)
      return;
    if (new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
      setErrorBanner("Session end time must be after start time.");
      return;
    }
    setErrorBanner(null);
    createSessionMutation.mutate();
  }

  return (
    <div className="space-y-5 text-start">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">
          {t("cohortsTitle")}
        </h1>
        <PermissionGate permission={PERMISSIONS.COHORTS_WRITE}>
          <Button
            type="button"
            variant="primary"
            onClick={() => setShowCohortForm((s) => !s)}
          >
            {showCohortForm ? (
              <X className="h-4 w-4" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            <span>
              {showCohortForm ? tCommon("cancel") : t("createCohort")}
            </span>
          </Button>
        </PermissionGate>
      </div>

      {errorBanner && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {errorBanner}
        </div>
      )}

      {showCohortForm && (
        <form
          onSubmit={handleCreateCohort}
          className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-5 sm:grid-cols-3 lg:grid-cols-6"
        >
          <select
            required
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="h-10 rounded-lg border border-input bg-background px-2 text-sm"
          >
            <option value="">Select course...</option>
            {(coursesQuery.data?.items ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.slug}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            dir="ltr"
            placeholder="Code (e.g. ECODE-01)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="h-10 rounded-lg border border-input bg-background px-3 font-mono text-sm"
          />
          <input
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
          />
          <input
            type="date"
            required
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
          />
          <input
            type="number"
            min={1}
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm tabular-nums"
          />
          <Button
            type="submit"
            variant="primary"
            disabled={createCohortMutation.isPending}
          >
            {tCommon("save")}
          </Button>
        </form>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-5">
          {(cohortsQuery.data?.items ?? []).map((c) => (
            <div
              key={c.id}
              onClick={() => setSelectedCohortId(c.id)}
              className={`cursor-pointer rounded-xl border p-4 transition ${
                selectedCohortId === c.id
                  ? "border-eleven-emerald bg-eleven-emerald/5"
                  : "border-border bg-card hover:border-eleven-emerald/50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-eleven-emerald">
                  {c.code}
                </span>
                <PermissionGate permission={PERMISSIONS.COHORTS_DELETE}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteCohortMutation.mutate(c.id);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </PermissionGate>
              </div>
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                {formatCairoDate(c.startDate, locale)} —{" "}
                {formatCairoDate(c.endDate, locale)} · {c.enrolledCount}/
                {c.capacity ?? "∞"}
              </p>
              <Trial group={c} />
            </div>
          ))}
        </div>

        {/* Sessions Panel */}
        <div className="lg:col-span-7">
          {selectedCohortId && (
            <div className="space-y-4 rounded-xl border border-border bg-card p-5">
              <h2 className="text-base font-bold text-foreground">
                {t("createSession")}
              </h2>

              <PermissionGate permission={PERMISSIONS.SESSIONS_WRITE}>
                <form
                  onSubmit={handleCreateSession}
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                >
                  <input
                    type="text"
                    required
                    placeholder="Session title"
                    value={sessionTitle}
                    onChange={(e) => setSessionTitle(e.target.value)}
                    className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
                  />
                  <select
                    value={sessionType}
                    onChange={(e) =>
                      setSessionType(Number(e.target.value) as SessionType)
                    }
                    className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value={SessionType.InPerson}>In-Person</option>
                    <option value={SessionType.Online}>Online</option>
                    <option value={SessionType.Hybrid}>Hybrid</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Room (e.g. Studio 01)"
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
                  />
                  <input
                    type="url"
                    dir="ltr"
                    placeholder="Meeting link (https://...)"
                    value={meetingLink}
                    onChange={(e) => setMeetingLink(e.target.value)}
                    className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
                  />
                  <input
                    type="datetime-local"
                    required
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="h-9 rounded-lg border border-input bg-background px-3 text-xs"
                  />
                  <input
                    type="datetime-local"
                    required
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                    className="h-9 rounded-lg border border-input bg-background px-3 text-xs"
                  />
                  <div className="sm:col-span-2 flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={createSessionMutation.isPending}
                    >
                      {tCommon("save")}
                    </Button>
                  </div>
                </form>
              </PermissionGate>

              <div className="divide-y divide-border border-t border-border pt-2">
                {(sessionsQuery.data ?? []).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-foreground">{s.title}</p>
                      <p className="text-muted-foreground tabular-nums">
                        {formatCairoDateTime(s.startsAt, locale)} ·{" "}
                        {s.room || "—"}
                      </p>
                    </div>
                    <PermissionGate permission={PERMISSIONS.SESSIONS_DELETE}>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteSessionMutation.mutate(s.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </PermissionGate>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
