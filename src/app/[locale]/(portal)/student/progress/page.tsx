"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { TrendingUp, X } from "lucide-react";
import { queryKeys } from "@/lib/api/query-keys";
import {
  getMyEvaluationDetail,
  getMyEvaluationProgress,
  getMyEvaluations,
} from "@/lib/api/endpoints/student";
import { formatCairoDate } from "@/lib/format/datetime";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { Button } from "@/components/ui/button";

export default function StudentProgressPage() {
  const t = useTranslations("student.progress");
  const locale = useLocale();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const progressQuery = useQuery({
    queryKey: queryKeys.student.evaluationProgress(),
    queryFn: () => getMyEvaluationProgress(),
  });

  const evaluationsQuery = useQuery({
    queryKey: queryKeys.student.evaluations({ page }),
    queryFn: () => getMyEvaluations({ page, pageSize: 20 }),
  });

  const detailQuery = useQuery({
    queryKey: ["me", "evaluation-detail", selectedId],
    queryFn: () => getMyEvaluationDetail(selectedId!),
    enabled: Boolean(selectedId),
  });

  const series = progressQuery.data?.series ?? [];
  const evaluations = evaluationsQuery.data?.items ?? [];

  return (
    <div className="space-y-6 text-start">
      <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>

      {/* Accessible Criterion Progress Charts */}
      {series.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
            <TrendingUp
              className="h-4 w-4 text-eleven-emerald"
              aria-hidden="true"
            />
            <span>{t("chartsHeading")}</span>
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {series.map((criterion) => {
              const points = criterion.dataPoints ?? [];
              const latest = points[points.length - 1];
              const pct =
                latest && criterion.maxScore > 0
                  ? Math.min(100, (latest.score / criterion.maxScore) * 100)
                  : 0;

              return (
                <div
                  key={criterion.criterionId}
                  className="rounded-xl border border-border bg-card p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-foreground">
                      {criterion.criterionName}
                    </h3>
                    <span className="font-mono text-xs font-bold text-eleven-emerald tabular-nums">
                      {latest ? `${latest.score} / ${criterion.maxScore}` : "—"}
                    </span>
                  </div>

                  {/* Bar visual */}
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-eleven-emerald transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {/* Data points legend/timeline (never rely on color alone) */}
                  {points.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {points.map((pt, idx) => (
                        <span
                          key={`${criterion.criterionId}-${idx}`}
                          className="rounded bg-muted px-2 py-0.5 text-[11px] text-muted-foreground tabular-nums"
                        >
                          {formatCairoDate(pt.date, locale)}:{" "}
                          <strong className="text-foreground">
                            {pt.score}
                          </strong>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Evaluations List & Detail Breakdown */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-foreground">
          {t("evaluationsHeading")}
        </h2>

        {evaluationsQuery.isLoading ? (
          <div className="h-40 animate-pulse rounded-xl border border-border bg-card" />
        ) : evaluations.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-6">
              {evaluations.map((ev) => (
                <div
                  key={ev.id}
                  className={`rounded-xl border p-4 transition ${
                    selectedId === ev.id
                      ? "border-eleven-emerald bg-eleven-emerald/5"
                      : "border-border bg-card"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-foreground">
                      {ev.rubricName}
                    </h3>
                    <span className="font-mono text-sm font-extrabold text-eleven-emerald tabular-nums">
                      {ev.overallPercentage !== null
                        ? `${ev.overallPercentage.toFixed(1)}%`
                        : "—"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                    {ev.courseTitle} · {ev.cohortCode} ·{" "}
                    {formatCairoDate(ev.evaluationDate, locale)}
                  </p>
                  {ev.comments && (
                    <p className="mt-2 text-xs text-foreground">{ev.comments}</p>
                  )}
                  <div className="mt-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedId(ev.id)}
                    >
                      {t("viewBreakdown")}
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {selectedId && detailQuery.data && (
              <div className="rounded-xl border border-eleven-emerald/50 bg-card p-5 lg:col-span-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-foreground">
                      {detailQuery.data.rubricName}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {t("evaluator")}: {detailQuery.data.evaluatorName || "—"} ·{" "}
                      {formatCairoDate(detailQuery.data.evaluationDate, locale)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="rounded p-1 text-muted-foreground hover:bg-muted cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  {(detailQuery.data.scores ?? []).map((sc) => (
                    <div
                      key={sc.criterionId}
                      className="rounded-lg bg-muted/40 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span className="text-foreground">
                          {sc.criterionName}
                        </span>
                        <span className="font-mono text-eleven-emerald tabular-nums">
                          {sc.score} / {sc.maxScore}
                        </span>
                      </div>
                      {sc.comment && (
                        <p className="mt-1 text-muted-foreground">
                          {sc.comment}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            {t("noEvaluations")}
          </div>
        )}
        {evaluationsQuery.data && (
          <PaginationBar
            page={evaluationsQuery.data.page}
            totalPages={evaluationsQuery.data.totalPages}
            hasPreviousPage={evaluationsQuery.data.hasPreviousPage}
            hasNextPage={evaluationsQuery.data.hasNextPage}
            onPageChange={setPage}
          />
        )}
      </section>
    </div>
  );
}
