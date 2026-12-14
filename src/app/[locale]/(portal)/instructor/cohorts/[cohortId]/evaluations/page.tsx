"use client";

import { useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Eye, EyeOff, Pencil, Plus, X } from "lucide-react";
import { queryKeys } from "@/lib/api/query-keys";
import {
  createEvaluation,
  getCohortEvaluableStudents,
  getCohortRubricsLookup,
  getInstructorEvaluationDetail,
  listCohortEvaluations,
  updateEvaluation,
} from "@/lib/api/endpoints/instructor";
import { formatApiError, isApiRequestError } from "@/lib/api/errors";
import { formatCairoDate, getCairoTodayIsoDate } from "@/lib/format/datetime";
import { Button } from "@/components/ui/button";

export default function InstructorEvaluationsPage() {
  const { cohortId } = useParams<{ cohortId: string }>();
  const t = useTranslations("instructor.evaluations");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const queryClient = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [rowVersion, setRowVersion] = useState<string | null>(null);
  const [studentId, setStudentId] = useState("");
  const [rubricId, setRubricId] = useState("");
  const [evaluationDate, setEvaluationDate] = useState(
    () => getCairoTodayIsoDate()
  );
  const [comments, setComments] = useState("");
  const [isVisible, setIsVisible] = useState(true);
  const [scoresMap, setScoresMap] = useState<
    Record<string, { score: string; comment: string }>
  >({});
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const rubricsQuery = useQuery({
    queryKey: ["instructor", "cohorts", cohortId, "rubrics"],
    queryFn: () => getCohortRubricsLookup(cohortId),
  });

  const studentsQuery = useQuery({
    queryKey: ["instructor", "cohorts", cohortId, "students"],
    queryFn: () => getCohortEvaluableStudents(cohortId),
  });

  const evaluationsQuery = useQuery({
    queryKey: queryKeys.instructor.evaluations(cohortId, { page: 1 }),
    queryFn: () => listCohortEvaluations(cohortId, { page: 1, pageSize: 50 }),
  });

  const selectedRubric = rubricsQuery.data?.find((r) => r.id === rubricId);

  const saveMutation = useMutation({
    mutationFn: () => {
      const criteria = selectedRubric?.criteria ?? [];
      const scores = criteria.map((c) => ({
        criterionId: c.id,
        score: Number(scoresMap[c.id]?.score ?? 0),
        comment: scoresMap[c.id]?.comment?.trim() || null,
      }));

      if (editingId) {
        return updateEvaluation(editingId, {
          evaluationDate,
          comments: comments.trim() || null,
          isVisible,
          rowVersion,
          scores,
        });
      }

      return createEvaluation({
        cohortId,
        studentId,
        rubricId,
        evaluationDate,
        comments: comments.trim() || null,
        isVisible,
        scores,
      });
    },
    onSuccess: () => {
      resetForm();
      setErrorBanner(null);
      void queryClient.invalidateQueries({
        queryKey: ["instructor", "cohorts", cohortId, "evaluations"],
      });
    },
    onError: (err) => {
      if (isApiRequestError(err) && err.isConflict) {
        setErrorBanner(t("conflictError"));
      } else {
        setErrorBanner(formatApiError(err, tCommon("error")));
      }
    },
  });

  function resetForm() {
    setShowForm(false);
    setEditingId(null);
    setRowVersion(null);
    setStudentId("");
    setRubricId("");
    setComments("");
    setIsVisible(true);
    setScoresMap({});
  }

  async function startEdit(evaluationId: string) {
    setErrorBanner(null);
    try {
      const detail = await getInstructorEvaluationDetail(evaluationId);
      setEditingId(detail.id);
      setRowVersion(detail.rowVersion);
      setStudentId(detail.studentId);
      setRubricId(detail.rubricId);
      setEvaluationDate(
        detail.evaluationDate ? detail.evaluationDate.slice(0, 10) : getCairoTodayIsoDate()
      );
      setComments(detail.comments ?? "");
      setIsVisible(detail.isVisible);
      const nextScores: Record<string, { score: string; comment: string }> = {};
      for (const s of detail.scores ?? []) {
        nextScores[s.criterionId] = {
          score: String(s.score),
          comment: s.comment ?? "",
        };
      }
      setScoresMap(nextScores);
      setShowForm(true);
    } catch (err) {
      setErrorBanner(formatApiError(err, tCommon("error")));
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!rubricId || (!editingId && !studentId)) return;
    const criteria = selectedRubric?.criteria ?? [];
    if (criteria.length === 0) {
      setErrorBanner("Selected rubric has no criteria configured.");
      return;
    }
    for (const c of criteria) {
      const val = Number(scoresMap[c.id]?.score ?? 0);
      if (!Number.isFinite(val) || val < 0 || val > c.maxScore) {
        setErrorBanner(
          `Score for "${c.name ?? c.id}" must be between 0 and ${c.maxScore}.`
        );
        return;
      }
    }
    setErrorBanner(null);
    saveMutation.mutate();
  }

  return (
    <div className="space-y-5 text-start">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-foreground">{t("title")}</h1>
        <Button
          type="button"
          variant="primary"
          onClick={() => (showForm ? resetForm() : setShowForm(true))}
        >
          {showForm ? (
            <X className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Plus className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{showForm ? tCommon("cancel") : t("createNew")}</span>
        </Button>
      </div>

      {errorBanner && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {errorBanner}
        </div>
      )}

      {/* Create / Edit Evaluation Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-border bg-card p-5"
        >
          <h2 className="text-base font-bold text-foreground">
            {editingId ? t("editEvaluation") : t("createNew")}
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label
                htmlFor="eval-student"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                {t("student")}
              </label>
              <select
                id="eval-student"
                required
                disabled={Boolean(editingId)}
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="">—</option>
                {(studentsQuery.data ?? []).map((st) => (
                  <option key={st.studentId} value={st.studentId}>
                    {st.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="eval-rubric"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                {t("rubric")}
              </label>
              <select
                id="eval-rubric"
                required
                disabled={Boolean(editingId)}
                value={rubricId}
                onChange={(e) => setRubricId(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="">—</option>
                {(rubricsQuery.data ?? []).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="eval-date"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                {t("date")}
              </label>
              <input
                id="eval-date"
                type="date"
                required
                value={evaluationDate}
                onChange={(e) => setEvaluationDate(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              />
            </div>
          </div>

          {/* Rubric Criteria Score Inputs */}
          {selectedRubric?.criteria && selectedRubric.criteria.length > 0 && (
            <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
              {selectedRubric.criteria.map((criterion) => (
                <div
                  key={criterion.id}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center"
                >
                  <div className="sm:col-span-5">
                    <p className="text-sm font-semibold text-foreground">
                      {criterion.name}
                    </p>
                    {criterion.description && (
                      <p className="text-xs text-muted-foreground">
                        {criterion.description}
                      </p>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={criterion.maxScore}
                      required
                      placeholder={`0–${criterion.maxScore}`}
                      value={scoresMap[criterion.id]?.score ?? ""}
                      onChange={(e) =>
                        setScoresMap((prev) => ({
                          ...prev,
                          [criterion.id]: {
                            score: e.target.value,
                            comment: prev[criterion.id]?.comment ?? "",
                          },
                        }))
                      }
                      className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <input
                      type="text"
                      placeholder={t("criterionComment")}
                      value={scoresMap[criterion.id]?.comment ?? ""}
                      onChange={(e) =>
                        setScoresMap((prev) => ({
                          ...prev,
                          [criterion.id]: {
                            score: prev[criterion.id]?.score ?? "0",
                            comment: e.target.value,
                          },
                        }))
                      }
                      className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div>
            <label
              htmlFor="eval-comments"
              className="mb-1 block text-xs font-medium text-foreground"
            >
              {t("comments")}
            </label>
            <textarea
              id="eval-comments"
              rows={2}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={(e) => setIsVisible(e.target.checked)}
            />
            <span>{t("visibleToStudent")}</span>
          </label>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={resetForm}>
              {tCommon("cancel")}
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending
                ? tCommon("loading")
                : t("saveEvaluation")}
            </Button>
          </div>
        </form>
      )}

      {/* Evaluations List */}
      {evaluationsQuery.isLoading ? (
        <div className="h-40 animate-pulse rounded-xl border border-border bg-card" />
      ) : evaluationsQuery.data?.items.length ? (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-start">{t("student")}</th>
                <th className="px-4 py-3 text-start">{t("rubric")}</th>
                <th className="px-4 py-3 text-start">{t("date")}</th>
                <th className="px-4 py-3 text-start">{t("overall")}</th>
                <th className="px-4 py-3 text-end">{tCommon("edit")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {evaluationsQuery.data.items.map((ev) => (
                <tr key={ev.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium text-foreground">
                    {ev.studentName}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {ev.rubricName}
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums">
                    {formatCairoDate(ev.evaluationDate, locale)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold tabular-nums text-eleven-emerald">
                        {ev.overallPercentage !== null
                          ? `${ev.overallPercentage.toFixed(1)}%`
                          : "—"}
                      </span>
                      {ev.isVisible ? (
                        <span className="inline-flex items-center gap-1 rounded bg-eleven-emerald/15 px-1.5 py-0.5 text-[10px] font-medium text-eleven-emerald">
                          <Eye className="h-3 w-3" />
                          {t("visibleBadge")}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          <EyeOff className="h-3 w-3" />
                          {t("draftBadge")}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void startEdit(ev.id)}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          {t("emptyTitle")}
        </div>
      )}
    </div>
  );
}
