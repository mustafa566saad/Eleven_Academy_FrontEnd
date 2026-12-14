"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  ArrowDown,
  ArrowUp,
  ClipboardList,
  ImagePlus,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { queryKeys } from "@/lib/api/query-keys";
import {
  createAdminCourse,
  deleteAdminCourse,
  listAdminCourses,
  reorderAdminCourses,
  updateAdminCourse,
  uploadCourseThumbnail,
} from "@/lib/api/endpoints/admin";
import { formatApiError } from "@/lib/api/errors";
import { validateImageUpload } from "@/lib/validation/files";
import { PERMISSIONS } from "@/lib/auth/rbac";
import type { AdminCourseDto } from "@/types/admin";
import { PermissionGate } from "@/components/shared/permission-gate";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { CourseRubricsDrawer } from "@/components/portal/course-rubrics-drawer";
import { Button } from "@/components/ui/button";

export default function AdminCoursesPage() {
  const t = useTranslations("admin.catalog");
  const tCommon = useTranslations("common");
  const queryClient = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [editingCourse, setEditingCourse] = useState<AdminCourseDto | null>(
    null
  );
  const [rubricsCourse, setRubricsCourse] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [page, setPage] = useState(1);
  const [slug, setSlug] = useState("");
  const [titleAr, setTitleAr] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [descAr, setDescAr] = useState("");
  const [descEn, setDescEn] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const coursesQuery = useQuery({
    queryKey: queryKeys.admin.courses({ page }),
    queryFn: () => listAdminCourses(page, 25),
  });

  const createMutation = useMutation({
    mutationFn: () => {
      const translations = [
        { languageCode: "ar", title: titleAr.trim(), description: descAr.trim() || null },
        ...(titleEn.trim()
          ? [{ languageCode: "en", title: titleEn.trim(), description: descEn.trim() || null }]
          : []),
      ];
      if (editingCourse) {
        return updateAdminCourse(editingCourse.id, {
          slug: slug.trim(),
          isPublished,
          displayOrder: editingCourse.displayOrder,
          translations,
        });
      }
      return createAdminCourse({
        slug: slug.trim(),
        isPublished,
        translations,
      });
    },
    onSuccess: () => {
      setShowForm(false);
      setEditingCourse(null);
      setSlug("");
      setTitleAr("");
      setTitleEn("");
      setDescAr("");
      setDescEn("");
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "courses"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const thumbMutation = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) =>
      uploadCourseThumbnail(id, file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "courses"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAdminCourse(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "courses"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const reorderMutation = useMutation({
    mutationFn: (ids: string[]) => reorderAdminCourses(ids),
    onSuccess: () => {
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "courses"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const items = coursesQuery.data?.items ?? [];

  function moveItem(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    reorderMutation.mutate(copy.map((c) => c.id));
  }

  function startEditCourse(c: AdminCourseDto) {
    const ar = c.translations?.find((tr) => tr.languageCode === "ar");
    const en = c.translations?.find((tr) => tr.languageCode === "en");
    setEditingCourse(c);
    setSlug(c.slug ?? "");
    setTitleAr(ar?.title ?? "");
    setTitleEn(en?.title ?? "");
    setDescAr(ar?.description ?? "");
    setDescEn(en?.description ?? "");
    setIsPublished(c.isPublished);
    setShowForm(true);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!slug.trim() || !titleAr.trim()) return;
    createMutation.mutate();
  }

  return (
    <div className="space-y-5 text-start">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">
          {t("coursesTitle")}
        </h1>
        <PermissionGate permission={PERMISSIONS.COURSES_WRITE}>
          <Button
            type="button"
            variant="primary"
            onClick={() => setShowForm((s) => !s)}
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{showForm ? tCommon("cancel") : t("createCourse")}</span>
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

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-border bg-card p-5"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <input
              type="text"
              required
              dir="ltr"
              placeholder={t("slug")}
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 font-mono text-sm"
            />
            <input
              type="text"
              required
              placeholder={t("titleAr")}
              value={titleAr}
              onChange={(e) => setTitleAr(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            />
            <input
              type="text"
              placeholder={t("titleEn")}
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <textarea
              rows={2}
              placeholder="Description (AR)"
              value={descAr}
              onChange={(e) => setDescAr(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Description (EN)"
              value={descEn}
              onChange={(e) => setDescEn(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              <span>{t("published")}</span>
            </label>
            <Button
              type="submit"
              variant="primary"
              disabled={createMutation.isPending}
            >
              {tCommon("save")}
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-start">#</th>
              <th className="px-4 py-3 text-start">{t("slug")}</th>
              <th className="px-4 py-3 text-start">{t("titleAr")}</th>
              <th className="px-4 py-3 text-start">Status</th>
              <th className="px-4 py-3 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((c, idx) => {
              const ar = c.translations?.find((tr) => tr.languageCode === "ar");
              const en = c.translations?.find((tr) => tr.languageCode === "en");
              return (
                <tr key={c.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3">
                    <PermissionGate
                      permission={PERMISSIONS.COURSES_WRITE}
                      fallback={
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                          {idx + 1}
                        </span>
                      }
                    >
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0 || reorderMutation.isPending}
                          onClick={() => moveItem(idx, -1)}
                          className="rounded p-1 hover:bg-muted disabled:opacity-30 cursor-pointer"
                          aria-label="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={
                            idx === items.length - 1 || reorderMutation.isPending
                          }
                          onClick={() => moveItem(idx, 1)}
                          className="rounded p-1 hover:bg-muted disabled:opacity-30 cursor-pointer"
                          aria-label="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </PermissionGate>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{c.slug}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-foreground">{ar?.title}</p>
                    {en?.title && (
                      <p className="text-xs text-muted-foreground">{en.title}</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-semibold ${
                        c.isPublished
                          ? "bg-eleven-emerald/15 text-eleven-emerald"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {c.isPublished ? t("published") : t("draft")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <PermissionGate permission={PERMISSIONS.COURSES_WRITE}>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => startEditCourse(c)}
                          aria-label={tCommon("edit")}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setRubricsCourse({
                              id: c.id,
                              title: ar?.title || c.slug || c.id,
                            })
                          }
                          aria-label="Rubrics"
                        >
                          <ClipboardList className="h-3.5 w-3.5" />
                        </Button>
                        <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-medium hover:border-eleven-emerald">
                          <ImagePlus className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">
                            {t("uploadThumbnail")}
                          </span>
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp"
                            className="sr-only"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) {
                                const err = validateImageUpload(f);
                                if (err) {
                                  setErrorBanner(err);
                                } else {
                                  setErrorBanner(null);
                                  thumbMutation.mutate({ id: c.id, file: f });
                                }
                              }
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </PermissionGate>
                      <PermissionGate permission={PERMISSIONS.COURSES_DELETE}>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteMutation.mutate(c.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </PermissionGate>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {coursesQuery.data && (
        <PaginationBar
          page={coursesQuery.data.page}
          totalPages={coursesQuery.data.totalPages}
          hasPreviousPage={coursesQuery.data.hasPreviousPage}
          hasNextPage={coursesQuery.data.hasNextPage}
          onPageChange={setPage}
        />
      )}

      {rubricsCourse && (
        <CourseRubricsDrawer
          courseId={rubricsCourse.id}
          courseTitle={rubricsCourse.title}
          onClose={() => setRubricsCourse(null)}
        />
      )}
    </div>
  );
}
