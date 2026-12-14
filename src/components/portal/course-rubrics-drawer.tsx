"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ClipboardList, Plus, Trash2, X } from "lucide-react";
import {
  createCourseRubric,
  createRubricCriterion,
  deleteAdminCriterion,
  deleteAdminRubric,
  listCourseRubrics,
  listRubricCriteria,
} from "@/lib/api/endpoints/admin";
import { formatApiError } from "@/lib/api/errors";
import { PERMISSIONS } from "@/lib/auth/rbac";
import { PermissionGate } from "@/components/shared/permission-gate";
import { Button } from "@/components/ui/button";

interface CourseRubricsDrawerProps {
  courseId: string;
  courseTitle: string;
  onClose: () => void;
}

export function CourseRubricsDrawer({
  courseId,
  courseTitle,
  onClose,
}: CourseRubricsDrawerProps) {
  const tCommon = useTranslations("common");
  const queryClient = useQueryClient();

  const [selectedRubricId, setSelectedRubricId] = useState<string | null>(null);
  const [rubricName, setRubricName] = useState("");
  const [rubricDesc, setRubricDesc] = useState("");
  const [critNameAr, setCritNameAr] = useState("");
  const [critNameEn, setCritNameEn] = useState("");
  const [critMaxScore, setCritMaxScore] = useState("10");
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const rubricsQuery = useQuery({
    queryKey: ["admin", "courses", courseId, "rubrics"],
    queryFn: () => listCourseRubrics(courseId),
  });

  const criteriaQuery = useQuery({
    queryKey: ["admin", "rubrics", selectedRubricId, "criteria"],
    queryFn: () => listRubricCriteria(selectedRubricId!),
    enabled: Boolean(selectedRubricId),
  });

  const createRubricMutation = useMutation({
    mutationFn: () =>
      createCourseRubric(courseId, {
        name: rubricName.trim(),
        description: rubricDesc.trim() || null,
        isActive: true,
      }),
    onSuccess: (created) => {
      setRubricName("");
      setRubricDesc("");
      setSelectedRubricId(created.id);
      setErrorBanner(null);
      void queryClient.invalidateQueries({
        queryKey: ["admin", "courses", courseId, "rubrics"],
      });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const deleteRubricMutation = useMutation({
    mutationFn: (id: string) => deleteAdminRubric(id),
    onSuccess: (_, id) => {
      if (selectedRubricId === id) setSelectedRubricId(null);
      setErrorBanner(null);
      void queryClient.invalidateQueries({
        queryKey: ["admin", "courses", courseId, "rubrics"],
      });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const createCriterionMutation = useMutation({
    mutationFn: () =>
      createRubricCriterion(selectedRubricId!, {
        maxScore: Number(critMaxScore) || 10,
        isActive: true,
        translations: [
          { languageCode: "ar", name: critNameAr.trim() },
          ...(critNameEn.trim()
            ? [{ languageCode: "en", name: critNameEn.trim() }]
            : []),
        ],
      }),
    onSuccess: () => {
      setCritNameAr("");
      setCritNameEn("");
      setCritMaxScore("10");
      setErrorBanner(null);
      void queryClient.invalidateQueries({
        queryKey: ["admin", "rubrics", selectedRubricId, "criteria"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["admin", "courses", courseId, "rubrics"],
      });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const deleteCriterionMutation = useMutation({
    mutationFn: (id: string) => deleteAdminCriterion(id),
    onSuccess: () => {
      setErrorBanner(null);
      void queryClient.invalidateQueries({
        queryKey: ["admin", "rubrics", selectedRubricId, "criteria"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["admin", "courses", courseId, "rubrics"],
      });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  return (
    <section className="space-y-4 rounded-xl border border-eleven-emerald/50 bg-card p-5 text-start">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
          <ClipboardList className="h-4 w-4 text-eleven-emerald" />
          <span>Rubrics & Criteria — {courseTitle}</span>
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-muted-foreground hover:bg-muted cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {errorBanner && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          {errorBanner}
        </div>
      )}

      <PermissionGate permission={PERMISSIONS.COURSES_WRITE}>
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!rubricName.trim()) return;
            createRubricMutation.mutate();
          }}
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
        >
          <input
            type="text"
            required
            placeholder="Rubric name"
            value={rubricName}
            onChange={(e) => setRubricName(e.target.value)}
            className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Description (optional)"
            value={rubricDesc}
            onChange={(e) => setRubricDesc(e.target.value)}
            className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
          />
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={createRubricMutation.isPending}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{tCommon("save")}</span>
          </Button>
        </form>
      </PermissionGate>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-5">
          {(rubricsQuery.data ?? []).map((r) => (
            <div
              key={r.id}
              onClick={() => setSelectedRubricId(r.id)}
              className={`flex items-center justify-between gap-2 rounded-lg border p-3 text-xs cursor-pointer transition ${
                selectedRubricId === r.id
                  ? "border-eleven-emerald bg-eleven-emerald/10"
                  : "border-border bg-background hover:border-eleven-emerald/50"
              }`}
            >
              <div>
                <p className="font-bold text-foreground">{r.name}</p>
                <p className="text-muted-foreground tabular-nums">
                  {r.criteriaCount} criteria
                </p>
              </div>
              <PermissionGate permission={PERMISSIONS.COURSES_WRITE}>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={deleteRubricMutation.isPending}
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteRubricMutation.mutate(r.id);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </PermissionGate>
            </div>
          ))}
        </div>

        <div className="space-y-3 lg:col-span-7">
          {selectedRubricId && (
            <>
              <PermissionGate permission={PERMISSIONS.COURSES_WRITE}>
                <form
                  onSubmit={(e: FormEvent) => {
                    e.preventDefault();
                    if (!critNameAr.trim() || Number(critMaxScore) <= 0) return;
                    createCriterionMutation.mutate();
                  }}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-4"
                >
                  <input
                    type="text"
                    required
                    placeholder="Criterion (AR)"
                    value={critNameAr}
                    onChange={(e) => setCritNameAr(e.target.value)}
                    className="h-9 rounded-lg border border-input bg-background px-3 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Criterion (EN)"
                    value={critNameEn}
                    onChange={(e) => setCritNameEn(e.target.value)}
                    className="h-9 rounded-lg border border-input bg-background px-3 text-xs"
                  />
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    required
                    value={critMaxScore}
                    onChange={(e) => setCritMaxScore(e.target.value)}
                    className="h-9 rounded-lg border border-input bg-background px-3 text-xs tabular-nums"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={createCriterionMutation.isPending}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{tCommon("save")}</span>
                  </Button>
                </form>
              </PermissionGate>

              <div className="divide-y divide-border rounded-lg border border-border bg-background">
                {(criteriaQuery.data ?? []).map((c) => {
                  const ar = c.translations?.find((tr) => tr.languageCode === "ar");
                  const en = c.translations?.find((tr) => tr.languageCode === "en");
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-foreground">
                          {ar?.name || en?.name}
                        </span>
                        {en?.name && ar?.name && (
                          <span className="ms-2 text-muted-foreground">
                            ({en.name})
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-eleven-emerald tabular-nums">
                          / {c.maxScore}
                        </span>
                        <PermissionGate permission={PERMISSIONS.COURSES_WRITE}>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={deleteCriterionMutation.isPending}
                            onClick={() => deleteCriterionMutation.mutate(c.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </PermissionGate>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
