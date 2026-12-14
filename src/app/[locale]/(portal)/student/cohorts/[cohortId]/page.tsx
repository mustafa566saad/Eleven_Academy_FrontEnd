"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  BookOpen,
  Calendar,
  Download,
  ExternalLink,
  FileText,
  MapPin,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { queryKeys } from "@/lib/api/query-keys";
import {
  getMyCohortMaterials,
  getMyCohortSessions,
} from "@/lib/api/endpoints/student";
import { isApiRequestError } from "@/lib/api/errors";
import { formatCairoDateTime, formatCairoTime } from "@/lib/format/datetime";
import { useFileDownload } from "@/hooks/use-file-download";
import { PaymentOverdueBanner } from "@/components/portal/payment-overdue-banner";
import { Button } from "@/components/ui/button";

function getSafeExternalUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export default function StudentCohortWorkspacePage() {
  const { cohortId } = useParams<{ cohortId: string }>();
  const t = useTranslations("student.cohortWorkspace");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const { downloadFile, downloadingUrl } = useFileDownload();

  const [tab, setTab] = useState<"sessions" | "materials">("sessions");
  const [materialsPage, setMaterialsPage] = useState(1);

  const sessionsQuery = useQuery({
    queryKey: queryKeys.student.cohortSessions(cohortId),
    queryFn: () => getMyCohortSessions(cohortId),
  });

  const materialsQuery = useQuery({
    queryKey: queryKeys.student.cohortMaterials(cohortId, materialsPage),
    queryFn: () => getMyCohortMaterials(cohortId, materialsPage, 20),
    enabled: tab === "materials",
  });

  const sessionsLocked =
    sessionsQuery.isError &&
    isApiRequestError(sessionsQuery.error) &&
    sessionsQuery.error.isForbidden;

  const materialsLocked =
    materialsQuery.isError &&
    isApiRequestError(materialsQuery.error) &&
    materialsQuery.error.isForbidden;

  return (
    <div className="space-y-5 text-start">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="font-mono text-xs text-muted-foreground" dir="ltr">
            {cohortId}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("sessions")}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition cursor-pointer ${
              tab === "sessions"
                ? "bg-eleven-emerald text-white"
                : "border border-border bg-card text-foreground hover:border-eleven-emerald"
            }`}
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("sessionsTab")}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("materials")}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition cursor-pointer ${
              tab === "materials"
                ? "bg-eleven-emerald text-white"
                : "border border-border bg-card text-foreground hover:border-eleven-emerald"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("materialsTab")}</span>
          </button>

          <Link
            href={`/student/cohorts/${cohortId}/assignments`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:border-eleven-emerald"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("assignmentsTab")}</span>
          </Link>
        </div>
      </div>

      {/* Sessions Tab */}
      {tab === "sessions" && (
        <div className="space-y-3">
          {sessionsLocked ? (
            <PaymentOverdueBanner
              detail={
                isApiRequestError(sessionsQuery.error)
                  ? sessionsQuery.error.message
                  : null
              }
            />
          ) : sessionsQuery.isLoading ? (
            <div className="h-40 animate-pulse rounded-xl border border-border bg-card" />
          ) : sessionsQuery.data?.length ? (
            sessionsQuery.data.map((session) => (
              <div
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-foreground">
                      {session.title}
                    </h2>
                    <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                      {t(`sessionTypes.${session.type}`)}
                    </span>
                  </div>
                  {session.description && (
                    <p className="text-xs text-muted-foreground">
                      {session.description}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {formatCairoDateTime(session.startsAt, locale)} —{" "}
                    {formatCairoTime(session.endsAt, locale)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {session.room && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1.5 text-xs font-medium text-foreground">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("room")}: {session.room}
                    </span>
                  )}
                  {(() => {
                    const safeMeetingUrl = getSafeExternalUrl(session.meetingLink);
                    if (!safeMeetingUrl) return null;
                    return (
                      <a
                        href={safeMeetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-eleven-emerald px-3 text-xs font-bold text-white hover:bg-eleven-emerald/90"
                      >
                        <span>{t("joinMeeting")}</span>
                        <ExternalLink className="h-3.5 w-3.5 rtl:scale-x-[-1]" aria-hidden="true" />
                      </a>
                    );
                  })()}
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
              {t("noSessions")}
            </div>
          )}
        </div>
      )}

      {/* Materials Tab (handles 403 Payment Overdue gracefully) */}
      {tab === "materials" && (
        <div className="space-y-3">
          {materialsLocked ? (
            <PaymentOverdueBanner
              detail={
                isApiRequestError(materialsQuery.error)
                  ? materialsQuery.error.message
                  : null
              }
            />
          ) : materialsQuery.isLoading ? (
            <div className="h-40 animate-pulse rounded-xl border border-border bg-card" />
          ) : materialsQuery.data?.items.length ? (
            <>
              <div className="space-y-3">
                {materialsQuery.data.items.map((mat) => (
                  <div
                    key={mat.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4"
                  >
                    <div>
                      <h2 className="text-sm font-bold text-foreground">
                        {mat.title}
                      </h2>
                      {mat.description && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {mat.description}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                        {mat.fileName} ·{" "}
                        {formatCairoDateTime(mat.createdAt, locale)}
                      </p>
                    </div>

                    {mat.url && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={downloadingUrl === mat.url}
                        onClick={() =>
                          void downloadFile(mat.url!, mat.fileName)
                        }
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t("download")}</span>
                      </Button>
                    )}
                  </div>
                ))}
              </div>

              {materialsQuery.data.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-xs">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!materialsQuery.data.hasPreviousPage}
                    onClick={() => setMaterialsPage((p) => Math.max(1, p - 1))}
                  >
                    {tCommon("previous")}
                  </Button>
                  <span className="text-muted-foreground tabular-nums">
                    {tCommon("pageOf", {
                      page: materialsQuery.data.page,
                      total: materialsQuery.data.totalPages,
                    })}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!materialsQuery.data.hasNextPage}
                    onClick={() => setMaterialsPage((p) => p + 1)}
                  >
                    {tCommon("next")}
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
              {t("noMaterials")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
