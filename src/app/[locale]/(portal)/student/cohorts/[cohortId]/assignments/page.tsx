"use client";

import { useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  History,
  Upload,
  X,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { isRtlLocale } from "@/i18n/routing";
import { queryKeys } from "@/lib/api/query-keys";
import {
  getMyAssignmentSubmissions,
  getMyCohortAssignments,
  submitMyAssignment,
} from "@/lib/api/endpoints/student";
import { formatApiError, isApiRequestError } from "@/lib/api/errors";
import { formatCairoDateTime, parseBackendDate } from "@/lib/format/datetime";
import { validateDocumentUpload } from "@/lib/validation/files";
import { LatePolicy } from "@/types/enums";
import { useFileDownload } from "@/hooks/use-file-download";
import { PaymentOverdueBanner } from "@/components/portal/payment-overdue-banner";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { Button } from "@/components/ui/button";

export default function StudentCohortAssignmentsPage() {
  const { cohortId } = useParams<{ cohortId: string }>();
  const t = useTranslations("student.assignments");
  const tWorkspace = useTranslations("student.cohortWorkspace");
  const tInstAsg = useTranslations("instructor.assignments");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const BackIcon = isRtlLocale(locale) ? ArrowRight : ArrowLeft;
  const queryClient = useQueryClient();
  const [activeAssignmentId, setActiveAssignmentId] = useState<string | null>(
    null
  );
  const [responseText, setResponseText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [nowMs] = useState(() => Date.now());

  const { downloadFile, downloadingUrl } = useFileDownload((err) => {
    setErrorMsg(isApiRequestError(err) ? err.message : tCommon("error"));
  });

  const assignmentsQuery = useQuery({
    queryKey: queryKeys.student.cohortAssignments(cohortId, page),
    queryFn: () => getMyCohortAssignments(cohortId, page, 20),
  });

  const historyQuery = useQuery({
    queryKey: ["me", "assignment-history", activeAssignmentId],
    queryFn: () => getMyAssignmentSubmissions(activeAssignmentId!),
    enabled: Boolean(activeAssignmentId),
  });

  const submitMutation = useMutation({
    mutationFn: () => {
      if (!activeAssignmentId) throw new Error("No assignment selected");
      return submitMyAssignment(activeAssignmentId, { responseText, files });
    },
    onSuccess: () => {
      setResponseText("");
      setFiles([]);
      setErrorMsg(null);
      setSuccessMsg(t("submittedSuccess"));
      void queryClient.invalidateQueries({
        queryKey: ["me", "cohorts", cohortId, "assignments"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["me", "assignment-history", activeAssignmentId],
      });
    },
    onError: (err) => {
      setSuccessMsg(null);
      setErrorMsg(formatApiError(err, tCommon("error")));
    },
  });

  const isLocked =
    assignmentsQuery.isError &&
    isApiRequestError(assignmentsQuery.error) &&
    assignmentsQuery.error.isForbidden;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!responseText.trim() && files.length === 0) return;
    submitMutation.mutate();
  }

  return (
    <div className="space-y-5 text-start">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>
        <Link
          href={`/student/cohorts/${cohortId}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:border-eleven-emerald"
        >
          <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{tWorkspace("sessionsTab")} / {tWorkspace("materialsTab")}</span>
        </Link>
      </div>

      {isLocked && (
        <PaymentOverdueBanner
          detail={
            isApiRequestError(assignmentsQuery.error)
              ? assignmentsQuery.error.message
              : null
          }
        />
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-eleven-emerald/40 bg-eleven-emerald/10 px-4 py-3 text-sm text-eleven-emerald">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {!isLocked && (
        <div className="space-y-4">
          {assignmentsQuery.isLoading ? (
            <div className="h-40 animate-pulse rounded-xl border border-border bg-card" />
          ) : assignmentsQuery.data?.items.length ? (
            assignmentsQuery.data.items.map((asg) => {
              const isOpen = activeAssignmentId === asg.id;
              const sub = asg.mySubmission;
              const dueObj = parseBackendDate(asg.dueDate);
              const isPastDue = dueObj ? dueObj.getTime() < nowMs : false;
              const blockedByLatePolicy =
                isPastDue && asg.latePolicy?.policy === LatePolicy.Reject;
              const canSubmit = (!sub || sub.canResubmit) && !blockedByLatePolicy;

              return (
                <div
                  key={asg.id}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <h2 className="text-base font-bold text-foreground">
                        {asg.title}
                      </h2>
                      {asg.description && (
                        <p className="max-w-2xl text-sm text-muted-foreground whitespace-pre-line">
                          {asg.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {t("dueDate")}:{" "}
                          {formatCairoDateTime(asg.dueDate, locale)}
                        </span>
                        <span>
                          {t("maxScore")}: {asg.maxScore}
                        </span>
                        <span>
                          {t("attempts")}: {sub?.attemptsUsed ?? 0} /{" "}
                          {asg.maxAttempts ?? t("unlimited")}
                        </span>
                        {asg.latePolicy && (
                          <span className="rounded bg-muted px-2 py-0.5 font-medium text-foreground">
                            {tInstAsg(`latePolicies.${asg.latePolicy.policy}`)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {sub?.finalScore !== null &&
                        sub?.finalScore !== undefined && (
                          <span className="rounded-lg bg-eleven-emerald/15 px-3 py-1.5 font-mono text-xs font-bold text-eleven-emerald tabular-nums">
                            {sub.finalScore} / {asg.maxScore}
                          </span>
                        )}

                      <Button
                        type="button"
                        variant={isOpen ? "outline" : "primary"}
                        size="sm"
                        onClick={() => {
                          setSuccessMsg(null);
                          setErrorMsg(null);
                          setResponseText("");
                          setFiles([]);
                          setActiveAssignmentId(isOpen ? null : asg.id);
                        }}
                      >
                        {isOpen ? (
                          <X className="h-3.5 w-3.5" />
                        ) : canSubmit ? (
                          <Upload className="h-3.5 w-3.5" />
                        ) : (
                          <History className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {isOpen
                            ? tCommon("cancel")
                            : !canSubmit
                              ? t("history")
                              : sub
                                ? t("resubmitWork")
                                : t("submitWork")}
                        </span>
                      </Button>
                    </div>
                  </div>

                  {/* Assignment Attachments */}
                  {asg.attachments && asg.attachments.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {asg.attachments.map((att) => (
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
                            void downloadFile(att.fileUrl, att.originalFileName)
                          }
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>{att.originalFileName}</span>
                        </Button>
                      ))}
                    </div>
                  )}

                  {/* Submission Form + Attempt History */}
                  {isOpen && (
                    <div className="mt-5 space-y-5 border-t border-border pt-5">
                      {canSubmit && (
                        <form onSubmit={handleSubmit} className="space-y-3">
                          <div>
                            <label
                              htmlFor={`resp-${asg.id}`}
                              className="mb-1 block text-xs font-medium text-foreground"
                            >
                              {t("responseText")}
                            </label>
                            <textarea
                              id={`resp-${asg.id}`}
                              rows={3}
                              value={responseText}
                              onChange={(e) => setResponseText(e.target.value)}
                              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={`files-${asg.id}`}
                              className="mb-1 block text-xs font-medium text-foreground"
                            >
                              {t("attachFiles")}
                            </label>
                            <input
                              id={`files-${asg.id}`}
                              type="file"
                              multiple
                              onChange={(e) => {
                                const picked = Array.from(e.target.files ?? []);
                                for (const f of picked) {
                                  const err = validateDocumentUpload(f);
                                  if (err) {
                                    setErrorMsg(err);
                                    e.target.value = "";
                                    return;
                                  }
                                }
                                setErrorMsg(null);
                                setFiles(picked);
                              }}
                              className="block w-full text-xs text-muted-foreground file:me-3 file:rounded-lg file:border-0 file:bg-eleven-emerald file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white"
                            />
                          </div>

                          <div className="flex justify-end">
                            <Button
                              type="submit"
                              variant="primary"
                              disabled={
                                submitMutation.isPending ||
                                (!responseText.trim() && files.length === 0)
                              }
                            >
                              {submitMutation.isPending
                                ? tCommon("loading")
                                : t("sendSubmission")}
                            </Button>
                          </div>
                        </form>
                      )}

                      {historyQuery.data && historyQuery.data.length > 0 && (
                        <div className="space-y-2">
                          <h3 className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                            <History className="h-3.5 w-3.5" />
                            <span>{t("history")}</span>
                          </h3>
                          {historyQuery.data.map((attempt) => (
                            <div
                              key={attempt.id}
                              className="rounded-lg border border-border bg-muted/30 p-3 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold">
                                  #{attempt.attemptNumber}
                                </span>
                                {attempt.submittedAt && (
                                  <span className="text-muted-foreground tabular-nums">
                                    {formatCairoDateTime(
                                      attempt.submittedAt,
                                      locale
                                    )}
                                  </span>
                                )}
                                {attempt.finalScore !== null && (
                                  <span className="font-mono font-bold text-eleven-emerald">
                                    {attempt.finalScore} / {asg.maxScore}
                                  </span>
                                )}
                              </div>
                              {attempt.feedback && (
                                <p className="mt-1.5 text-muted-foreground">
                                  {attempt.feedback}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
              {t("noAssignments")}
            </div>
          )}

          {assignmentsQuery.data && (
            <PaginationBar
              page={assignmentsQuery.data.page}
              totalPages={assignmentsQuery.data.totalPages}
              hasPreviousPage={assignmentsQuery.data.hasPreviousPage}
              hasNextPage={assignmentsQuery.data.hasNextPage}
              onPageChange={setPage}
            />
          )}
        </div>
      )}
    </div>
  );
}
