"use client";

import { useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  CheckCircle2,
  Clock,
  Download,
  Paperclip,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { queryKeys } from "@/lib/api/query-keys";
import {
  createCohortAssignment,
  deleteAssignment,
  deleteAssignmentAttachment,
  getAssignmentDetail,
  getInstructorSubmissionDetail,
  gradeSubmission,
  listAssignmentSubmissions,
  listCohortAssignments,
  updateAssignment,
  uploadAssignmentAttachment,
} from "@/lib/api/endpoints/instructor";
import { formatApiError } from "@/lib/api/errors";
import { formatCairoDateTime, parseBackendDate } from "@/lib/format/datetime";
import { validateDocumentUpload } from "@/lib/validation/files";
import { useFileDownload } from "@/hooks/use-file-download";
import { LatePolicy, SubmissionStatus } from "@/types/enums";
import type { AssignmentSummaryDto } from "@/types/instructor";
import { Button } from "@/components/ui/button";

function toLocalDateTimeInput(isoUtc: string): string {
  const d = parseBackendDate(isoUtc);
  if (!d) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function InstructorAssignmentsPage() {
  const { cohortId } = useParams<{ cohortId: string }>();
  const t = useTranslations("instructor.assignments");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { downloadFile, downloadingUrl } = useFileDownload();

  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(
    null
  );
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(
    null
  );
  const [gradedFilter, setGradedFilter] = useState<"all" | "graded" | "ungraded">(
    "all"
  );
  const [lateOnly, setLateOnly] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Assignment form fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [maxScore, setMaxScore] = useState("100");
  const [latePolicy, setLatePolicy] = useState<LatePolicy>(
    LatePolicy.AllowWithPenalty
  );
  const [penaltyPerDay, setPenaltyPerDay] = useState("10");
  const [maxPenalty, setMaxPenalty] = useState("50");
  const [maxAttempts, setMaxAttempts] = useState("");

  // Grading form fields
  const [gradeScore, setGradeScore] = useState("");
  const [gradeFeedback, setGradeFeedback] = useState<string | null>(null);

  const assignmentsQuery = useQuery({
    queryKey: queryKeys.instructor.assignments(cohortId, 1),
    queryFn: () => listCohortAssignments(cohortId, { page: 1, pageSize: 50 }),
  });

  const detailQuery = useQuery({
    queryKey: ["instructor", "assignment-detail", selectedAssignmentId],
    queryFn: () => getAssignmentDetail(selectedAssignmentId!),
    enabled: Boolean(selectedAssignmentId),
  });

  const submissionsQuery = useQuery({
    queryKey: queryKeys.instructor.submissions(selectedAssignmentId ?? "", {
      gradedFilter,
      lateOnly,
    }),
    queryFn: () =>
      listAssignmentSubmissions(selectedAssignmentId!, {
        graded:
          gradedFilter === "all" ? undefined : gradedFilter === "graded",
        late: lateOnly ? true : undefined,
        page: 1,
        pageSize: 50,
      }),
    enabled: Boolean(selectedAssignmentId),
  });

  const submissionDetailQuery = useQuery({
    queryKey: ["instructor", "submission-detail", selectedSubmissionId],
    queryFn: () => getInstructorSubmissionDetail(selectedSubmissionId!),
    enabled: Boolean(selectedSubmissionId),
  });

  const saveAssignmentMutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        dueDate: new Date(dueDate).toISOString(),
        maxScore: maxScore ? Number(maxScore) : 100,
        latePolicy,
        penaltyPercentPerDay:
          latePolicy === LatePolicy.AllowWithPenalty && penaltyPerDay
            ? Number(penaltyPerDay)
            : null,
        maxPenaltyPercent:
          latePolicy === LatePolicy.AllowWithPenalty && maxPenalty
            ? Number(maxPenalty)
            : null,
        maxAttempts: maxAttempts ? Number(maxAttempts) : null,
      };
      return editingId
        ? updateAssignment(editingId, payload)
        : createCohortAssignment(cohortId, payload);
    },
    onSuccess: (saved) => {
      resetForm();
      setSelectedAssignmentId(saved.id);
      setErrorBanner(null);
      void queryClient.invalidateQueries({
        queryKey: ["instructor", "cohorts", cohortId, "assignments"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["instructor", "assignment-detail", saved.id],
      });
    },
    onError: (err) => {
      setErrorBanner(formatApiError(err, tCommon("error")));
    },
  });

  const deleteAssignmentMutation = useMutation({
    mutationFn: (id: string) => deleteAssignment(id),
    onSuccess: (_, deletedId) => {
      if (selectedAssignmentId === deletedId) {
        setSelectedAssignmentId(null);
        setSelectedSubmissionId(null);
      }
      void queryClient.invalidateQueries({
        queryKey: ["instructor", "cohorts", cohortId, "assignments"],
      });
    },
    onError: (err) => {
      setErrorBanner(formatApiError(err, tCommon("error")));
    },
  });

  const attachMutation = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) =>
      uploadAssignmentAttachment(id, file),
    onSuccess: (_, vars) => {
      void queryClient.invalidateQueries({
        queryKey: ["instructor", "assignment-detail", vars.id],
      });
      void queryClient.invalidateQueries({
        queryKey: ["instructor", "cohorts", cohortId, "assignments"],
      });
    },
    onError: (err) => {
      setErrorBanner(formatApiError(err, tCommon("error")));
    },
  });

  const removeAttachMutation = useMutation({
    mutationFn: ({
      assignmentId,
      attachmentId,
    }: {
      assignmentId: string;
      attachmentId: string;
    }) => deleteAssignmentAttachment(assignmentId, attachmentId),
    onSuccess: (_, vars) => {
      void queryClient.invalidateQueries({
        queryKey: ["instructor", "assignment-detail", vars.assignmentId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["instructor", "cohorts", cohortId, "assignments"],
      });
    },
    onError: (err) => {
      setErrorBanner(formatApiError(err, tCommon("error")));
    },
  });

  const effectiveGradeFeedback =
    gradeFeedback ?? submissionDetailQuery.data?.feedback ?? "";

  const gradeMutation = useMutation({
    mutationFn: () => {
      if (!selectedSubmissionId) throw new Error("No submission selected");
      return gradeSubmission(selectedSubmissionId, {
        score: Number(gradeScore),
        feedback: effectiveGradeFeedback.trim() || null,
      });
    },
    onSuccess: () => {
      setErrorBanner(null);
      setGradeFeedback(null);
      void queryClient.invalidateQueries({
        queryKey: [
          "instructor",
          "assignments",
          selectedAssignmentId,
          "submissions",
        ],
      });
      void queryClient.invalidateQueries({
        queryKey: ["instructor", "submission-detail", selectedSubmissionId],
      });
    },
    onError: (err) => {
      setErrorBanner(formatApiError(err, tCommon("error")));
    },
  });

  function resetForm() {
    setShowForm(false);
    setEditingId(null);
    setTitle("");
    setDescription("");
    setDueDate("");
    setMaxScore("100");
    setLatePolicy(LatePolicy.AllowWithPenalty);
    setPenaltyPerDay("10");
    setMaxPenalty("50");
    setMaxAttempts("");
  }

  function startEdit(item: AssignmentSummaryDto) {
    setEditingId(item.id);
    setTitle(item.title ?? "");
    setDescription(item.description ?? "");
    setDueDate(toLocalDateTimeInput(item.dueDate));
    setMaxScore(String(item.maxScore));
    setLatePolicy(item.latePolicy);
    setPenaltyPerDay(String(item.penaltyPercentPerDay));
    setMaxPenalty(String(item.maxPenaltyPercent));
    setMaxAttempts(item.maxAttempts ? String(item.maxAttempts) : "");
    setShowForm(true);
  }

  function handleSaveAssignment(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !dueDate) return;
    const parsedMax = maxScore ? Number(maxScore) : 100;
    if (!Number.isFinite(parsedMax) || parsedMax <= 0) {
      setErrorBanner("Max score must be greater than 0.");
      return;
    }
    if (
      latePolicy === LatePolicy.AllowWithPenalty &&
      penaltyPerDay &&
      maxPenalty &&
      Number(penaltyPerDay) > Number(maxPenalty)
    ) {
      setErrorBanner("Penalty per day cannot exceed max penalty percentage.");
      return;
    }
    setErrorBanner(null);
    saveAssignmentMutation.mutate();
  }

  function handleSaveGrade(e: FormEvent) {
    e.preventDefault();
    if (gradeScore === "") return;
    const scoreNum = Number(gradeScore);
    const maxAllowed = detailQuery.data?.maxScore ?? 100;
    if (!Number.isFinite(scoreNum) || scoreNum < 0 || scoreNum > maxAllowed) {
      setErrorBanner(`Score must be between 0 and ${maxAllowed}.`);
      return;
    }
    setErrorBanner(null);
    gradeMutation.mutate();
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

      {/* Create / Edit Assignment Form */}
      {showForm && (
        <form
          onSubmit={handleSaveAssignment}
          className="space-y-4 rounded-xl border border-border bg-card p-5"
        >
          <h2 className="text-base font-bold text-foreground">
            {editingId ? t("editTitle") : t("createNew")}
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <label
                htmlFor="asg-title"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                {t("fieldTitle")}
              </label>
              <input
                id="asg-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="asg-due"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                {t("fieldDueDate")}
              </label>
              <input
                id="asg-due"
                type="datetime-local"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="asg-desc"
              className="mb-1 block text-xs font-medium text-foreground"
            >
              {t("fieldDescription")}
            </label>
            <textarea
              id="asg-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="asg-max-score"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                {t("fieldMaxScore")}
              </label>
              <input
                id="asg-max-score"
                type="number"
                min={1}
                value={maxScore}
                onChange={(e) => setMaxScore(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="asg-late-policy"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                {t("fieldLatePolicy")}
              </label>
              <select
                id="asg-late-policy"
                value={latePolicy}
                onChange={(e) =>
                  setLatePolicy(Number(e.target.value) as LatePolicy)
                }
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value={LatePolicy.Reject}>{t("latePolicies.0")}</option>
                <option value={LatePolicy.AllowWithPenalty}>
                  {t("latePolicies.1")}
                </option>
                <option value={LatePolicy.AllowNoPenalty}>
                  {t("latePolicies.2")}
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="asg-attempts"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                {t("fieldMaxAttempts")}
              </label>
              <input
                id="asg-attempts"
                type="number"
                min={1}
                value={maxAttempts}
                onChange={(e) => setMaxAttempts(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm tabular-nums"
              />
            </div>

            {latePolicy === LatePolicy.AllowWithPenalty && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="asg-pen-day"
                    className="mb-1 block text-xs font-medium text-foreground"
                  >
                    {t("fieldPenaltyPerDay")}
                  </label>
                  <input
                    id="asg-pen-day"
                    type="number"
                    min={0}
                    max={100}
                    value={penaltyPerDay}
                    onChange={(e) => setPenaltyPerDay(e.target.value)}
                    className="h-10 w-full rounded-lg border border-input bg-background px-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="asg-pen-max"
                    className="mb-1 block text-xs font-medium text-foreground"
                  >
                    {t("fieldMaxPenalty")}
                  </label>
                  <input
                    id="asg-pen-max"
                    type="number"
                    min={0}
                    max={100}
                    value={maxPenalty}
                    onChange={(e) => setMaxPenalty(e.target.value)}
                    className="h-10 w-full rounded-lg border border-input bg-background px-2 text-sm tabular-nums"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={resetForm}>
              {tCommon("cancel")}
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={saveAssignmentMutation.isPending}
            >
              {saveAssignmentMutation.isPending
                ? tCommon("loading")
                : t("saveAssignment")}
            </Button>
          </div>
        </form>
      )}

      {/* Split Workspace: Assignments List (left/start) + Detail & Submissions (right/end) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          {assignmentsQuery.isLoading ? (
            <div className="h-40 animate-pulse rounded-xl border border-border bg-card" />
          ) : assignmentsQuery.data?.items.length ? (
            assignmentsQuery.data.items.map((item) => {
              const active = selectedAssignmentId === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    setSelectedAssignmentId(item.id);
                    setSelectedSubmissionId(null);
                  }}
                  className={`cursor-pointer rounded-xl border p-4 transition ${
                    active
                      ? "border-eleven-emerald bg-eleven-emerald/5"
                      : "border-border bg-card hover:border-eleven-emerald/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-foreground">{item.title}</h3>
                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => startEdit(item)}
                        aria-label={tCommon("edit")}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteAssignmentMutation.mutate(item.id)}
                        aria-label={tCommon("delete")}
                      >
                        <Trash2
                          className="h-3.5 w-3.5 text-destructive"
                          aria-hidden="true"
                        />
                      </Button>
                    </div>
                  </div>

                  <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{formatCairoDateTime(item.dueDate, locale)}</span>
                    <span>·</span>
                    <span>
                      {t("fieldMaxScore")}: {item.maxScore}
                    </span>
                  </p>
                </div>
              );
            })
          ) : (
            <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
              {t("emptyAssignments")}
            </div>
          )}
        </div>

        {/* Selected Assignment: Attachments + Submissions + Grading */}
        <div className="space-y-5 lg:col-span-7">
          {selectedAssignmentId && detailQuery.data && (
            <>
              {/* Attachments Bar */}
              <div className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
                    <Paperclip className="h-4 w-4" aria-hidden="true" />
                    <span>{t("attachments")}</span>
                  </h2>
                  <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:border-eleven-emerald">
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t("addAttachment")}</span>
                    <input
                      type="file"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const err = validateDocumentUpload(f);
                          if (err) {
                            setErrorBanner(err);
                          } else {
                            setErrorBanner(null);
                            attachMutation.mutate({
                              id: selectedAssignmentId,
                              file: f,
                            });
                          }
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>

                {detailQuery.data.attachments &&
                detailQuery.data.attachments.length > 0 ? (
                  <ul className="mt-3 space-y-2">
                    {detailQuery.data.attachments.map((att) => (
                      <li
                        key={att.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 text-xs"
                      >
                        <span className="truncate font-medium text-foreground">
                          {att.originalFileName}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {att.fileUrl && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={downloadingUrl === att.fileUrl}
                              onClick={() =>
                                void downloadFile(
                                  att.fileUrl!,
                                  att.originalFileName
                                )
                              }
                            >
                              <Download className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              removeAttachMutation.mutate({
                                assignmentId: selectedAssignmentId,
                                attachmentId: att.id,
                              })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              {/* Submissions Table */}
              <div className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-bold text-foreground">
                    {t("submissions")}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {(["all", "ungraded", "graded"] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setGradedFilter(f)}
                        className={`rounded-lg px-2.5 py-1.5 font-medium cursor-pointer ${
                          gradedFilter === f
                            ? "bg-eleven-emerald text-white"
                            : "bg-muted text-foreground hover:bg-muted/80"
                        }`}
                      >
                        {f === "all"
                          ? t("filterAll")
                          : f === "graded"
                            ? t("filterGraded")
                            : t("filterUngraded")}
                      </button>
                    ))}
                    <label className="inline-flex items-center gap-1.5 cursor-pointer ps-2">
                      <input
                        type="checkbox"
                        checked={lateOnly}
                        onChange={(e) => setLateOnly(e.target.checked)}
                      />
                      <span>{t("filterLateOnly")}</span>
                    </label>
                  </div>
                </div>

                {submissionsQuery.data?.items.length ? (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-start text-xs">
                      <thead className="border-b border-border text-muted-foreground">
                        <tr>
                          <th className="py-2 text-start">{t("student")}</th>
                          <th className="py-2 text-start">{t("attempt")}</th>
                          <th className="py-2 text-start">{t("status")}</th>
                          <th className="py-2 text-start">{t("finalScore")}</th>
                          <th className="py-2 text-end">{t("gradeButton")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {submissionsQuery.data.items.map((sub) => (
                          <tr key={sub.id} className="hover:bg-muted/30">
                            <td className="py-2.5 font-medium text-foreground">
                              {sub.studentDisplayName}
                              {sub.isLate && (
                                <span className="ms-1.5 rounded bg-eleven-gold/20 px-1.5 py-0.5 text-[10px] font-semibold text-eleven-gold">
                                  {t("lateBadge")}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 tabular-nums">
                              #{sub.attemptNumber}
                            </td>
                            <td className="py-2.5">
                              {sub.status === SubmissionStatus.Graded ? (
                                <span className="inline-flex items-center gap-1 text-eleven-emerald font-medium">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  {t("gradedBadge")}
                                </span>
                              ) : (
                                <span className="text-muted-foreground">
                                  {t("pendingBadge")}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 font-mono tabular-nums">
                              {sub.finalScore !== null ? sub.finalScore : "—"}
                            </td>
                            <td className="py-2.5 text-end">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedSubmissionId(sub.id);
                                  setGradeScore(
                                    sub.score !== null ? String(sub.score) : ""
                                  );
                                  setGradeFeedback(null);
                                }}
                              >
                                {t("gradeButton")}
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-muted-foreground">
                    {t("emptySubmissions")}
                  </p>
                )}
              </div>

              {/* Submission Detail & Grading Form */}
              {selectedSubmissionId && submissionDetailQuery.data && (
                <form
                  onSubmit={handleSaveGrade}
                  className="space-y-4 rounded-xl border border-eleven-emerald/60 bg-card p-5"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-foreground">
                        {submissionDetailQuery.data.studentDisplayName} (#
                        {submissionDetailQuery.data.attemptNumber})
                      </h3>
                      {submissionDetailQuery.data.submittedAt && (
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {formatCairoDateTime(
                            submissionDetailQuery.data.submittedAt,
                            locale
                          )}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedSubmissionId(null)}
                      className="rounded p-1 text-muted-foreground hover:bg-muted cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {submissionDetailQuery.data.responseText && (
                    <div className="rounded-lg bg-muted/50 p-3 text-sm whitespace-pre-wrap text-foreground">
                      {submissionDetailQuery.data.responseText}
                    </div>
                  )}

                  {submissionDetailQuery.data.attachments &&
                    submissionDetailQuery.data.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {submissionDetailQuery.data.attachments.map((att) => (
                          <Button
                            key={att.id}
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={
                              !att.fileUrl || downloadingUrl === att.fileUrl
                            }
                            onClick={() =>
                              att.fileUrl &&
                              void downloadFile(
                                att.fileUrl,
                                att.originalFileName
                              )
                            }
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>{att.originalFileName}</span>
                          </Button>
                        ))}
                      </div>
                    )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label
                        htmlFor="grade-score"
                        className="mb-1 block text-xs font-medium text-foreground"
                      >
                        {t("score")} (0 – {detailQuery.data.maxScore})
                      </label>
                      <input
                        id="grade-score"
                        type="number"
                        step="0.25"
                        min={0}
                        max={detailQuery.data.maxScore}
                        required
                        value={gradeScore}
                        onChange={(e) => setGradeScore(e.target.value)}
                        className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="grade-feedback"
                        className="mb-1 block text-xs font-medium text-foreground"
                      >
                        {t("feedback")}
                      </label>
                      <input
                        id="grade-feedback"
                        type="text"
                        value={effectiveGradeFeedback}
                        onChange={(e) => setGradeFeedback(e.target.value)}
                        className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                      />
                    </div>
                  </div>

                  {submissionDetailQuery.data.earlierAttempts &&
                    submissionDetailQuery.data.earlierAttempts.length > 0 && (
                      <div className="border-t border-border pt-3 text-xs text-muted-foreground">
                        <p className="font-semibold text-foreground">
                          {t("earlierAttempts")}
                        </p>
                        <ul className="mt-1 space-y-1">
                          {submissionDetailQuery.data.earlierAttempts.map(
                            (prev) => (
                              <li key={prev.id} className="tabular-nums">
                                #{prev.attemptNumber} —{" "}
                                {prev.finalScore ?? "—"}
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    )}

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      disabled={gradeMutation.isPending}
                    >
                      {gradeMutation.isPending
                        ? tCommon("loading")
                        : t("saveGrade")}
                    </Button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
