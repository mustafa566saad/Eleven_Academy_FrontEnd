"use client";

import { AccentText } from "@/components/shared/accent-text";

import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  FileText,
  FolderOpen,
  Users,
} from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { isRtlLocale } from "@/i18n/routing";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS } from "@/lib/auth/rbac";
import { listAvailableCohorts } from "@/lib/api/endpoints/instructor";
import { formatCairoDate } from "@/lib/format/datetime";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { Button } from "@/components/ui/button";

const RECENT_COHORTS_KEY = "eleven_recent_instructor_cohorts";

function readRecentCohorts(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_COHORTS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function saveRecentCohort(cohortId: string) {
  if (typeof window === "undefined") return;
  const next = [
    cohortId,
    ...readRecentCohorts().filter((id) => id !== cohortId),
  ].slice(0, 6);
  try {
    window.localStorage.setItem(RECENT_COHORTS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export default function InstructorHubPage() {
  const t = useTranslations("instructor");
  const locale = useLocale();
  const rtl = isRtlLocale(locale);
  const router = useRouter();
  const { hasPermission } = useAuth();
  const [cohortInput, setCohortInput] = useState("");
  const [page, setPage] = useState(1);
  const [recentIds, setRecentIds] = useState<string[]>(() =>
    readRecentCohorts()
  );

  const canListCohorts = hasPermission(PERMISSIONS.COHORTS_READ);

  const cohortsQuery = useQuery({
    queryKey: ["instructor", "available-cohorts", page],
    queryFn: () => listAvailableCohorts(page, 24),
    enabled: canListCohorts,
  });

  const ArrowIcon = rtl ? ArrowLeft : ArrowRight;

  function handleOpenCohort(e: FormEvent) {
    e.preventDefault();
    const cleaned = cohortInput.trim();
    if (!cleaned) return;
    saveRecentCohort(cleaned);
    setRecentIds(readRecentCohorts());
    router.push(`/instructor/cohorts/${cleaned}/materials`);
  }

  return (
    <div className="space-y-6 text-start">
      <div>
        <h1 className="text-2xl font-bold text-foreground"><AccentText text={t("hubTitle")} phrase={t("hubTitleAccent")} /></h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("hubSubtitle")}</p>
      </div>

      {/* Quick Open by Cohort ID */}
      <form
        onSubmit={handleOpenCohort}
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label
            htmlFor="cohort-id-input"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            {t("quickOpenTitle")}
          </label>
          <input
            id="cohort-id-input"
            type="text"
            dir="ltr"
            value={cohortInput}
            onChange={(e) => setCohortInput(e.target.value)}
            placeholder={t("cohortIdPlaceholder")}
            className="h-10 w-full rounded-lg border border-input bg-background px-3 font-mono text-sm text-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <Button type="submit" variant="primary" className="h-10">
          <FolderOpen className="h-4 w-4" aria-hidden="true" />
          <span>{t("openWorkspace")}</span>
        </Button>
      </form>

      {/* Available Cohorts Grid (when user has cohorts.read) */}
      {canListCohorts && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground">
            {t("availableCohorts")}
          </h2>

          {cohortsQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-36 animate-pulse rounded-xl border border-border bg-card"
                />
              ))}
            </div>
          ) : cohortsQuery.data?.items.length ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {cohortsQuery.data.items.map((cohort) => (
                <div
                  key={cohort.id}
                  className="flex flex-col justify-between rounded-xl border border-border bg-card p-4 transition hover:border-eleven-emerald/60"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-eleven-emerald">
                        {cohort.code || cohort.id.slice(0, 8)}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-eleven-amber tabular-nums">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {cohort.enrolledCount}
                        {cohort.capacity ? ` / ${cohort.capacity}` : ""}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                      {formatCairoDate(cohort.startDate, locale)} —{" "}
                      {formatCairoDate(cohort.endDate, locale)}
                    </p>
                    {cohort.location && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {cohort.location}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs font-medium">
                    <Link
                      href={`/instructor/cohorts/${cohort.id}/materials`}
                      onClick={() => saveRecentCohort(cohort.id)}
                      className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-2 text-foreground transition hover:bg-eleven-emerald/15 hover:text-eleven-emerald"
                    >
                      <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t("tabs.materials")}</span>
                    </Link>
                    <Link
                      href={`/instructor/cohorts/${cohort.id}/assignments`}
                      onClick={() => saveRecentCohort(cohort.id)}
                      className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-2 text-foreground transition hover:bg-eleven-emerald/15 hover:text-eleven-emerald"
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t("tabs.assignments")}</span>
                    </Link>
                    <Link
                      href={`/instructor/cohorts/${cohort.id}/sessions`}
                      onClick={() => saveRecentCohort(cohort.id)}
                      className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-2 text-foreground transition hover:bg-eleven-emerald/15 hover:text-eleven-emerald"
                    >
                      <CalendarCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t("tabs.sessions")}</span>
                    </Link>
                    <Link
                      href={`/instructor/cohorts/${cohort.id}/evaluations`}
                      onClick={() => saveRecentCohort(cohort.id)}
                      className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-2 text-foreground transition hover:bg-eleven-emerald/15 hover:text-eleven-emerald"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t("tabs.evaluations")}</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
              {t("noCohortsYet")}
            </p>
          )}
          {cohortsQuery.data && (
            <PaginationBar
              page={cohortsQuery.data.page}
              totalPages={cohortsQuery.data.totalPages}
              hasPreviousPage={cohortsQuery.data.hasPreviousPage}
              hasNextPage={cohortsQuery.data.hasNextPage}
              onPageChange={setPage}
            />
          )}
        </section>
      )}

      {/* Recently Opened Cohorts */}
      {recentIds.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-foreground">
            {t("recentCohorts")}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recentIds.map((id) => (
              <Link
                key={id}
                href={`/instructor/cohorts/${id}/materials`}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm transition hover:border-eleven-emerald"
              >
                <span className="truncate font-mono text-xs text-foreground">
                  {id}
                </span>
                <ArrowIcon
                  className="h-4 w-4 shrink-0 text-eleven-emerald"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
