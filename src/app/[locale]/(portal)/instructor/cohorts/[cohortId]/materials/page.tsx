"use client";

import { useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  Download,
  FileCode2,
  FileText,
  Pencil,
  Plus,
  Presentation,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { queryKeys } from "@/lib/api/query-keys";
import {
  deleteMaterial,
  listCohortMaterials,
  updateMaterial,
  uploadCohortMaterial,
} from "@/lib/api/endpoints/instructor";
import { isApiRequestError } from "@/lib/api/errors";
import { formatCairoDateTime } from "@/lib/format/datetime";
import { validateDocumentUpload } from "@/lib/validation/files";
import { useFileDownload } from "@/hooks/use-file-download";
import { MaterialType } from "@/types/enums";
import type { MaterialDto } from "@/types/instructor";
import { Button } from "@/components/ui/button";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function InstructorMaterialsPage() {
  const { cohortId } = useParams<{ cohortId: string }>();
  const t = useTranslations("instructor.materials");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [showUpload, setShowUpload] = useState(false);
  const [editing, setEditing] = useState<MaterialDto | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const { downloadFile, downloadingUrl } = useFileDownload((err) => {
    setErrorBanner(isApiRequestError(err) ? err.message : tCommon("error"));
  });

  // Upload form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<MaterialType>(MaterialType.Document);
  const [file, setFile] = useState<File | null>(null);

  // Edit form state
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editType, setEditType] = useState<MaterialType>(MaterialType.Document);
  const [editOrder, setEditOrder] = useState(1);

  const materialsQuery = useQuery({
    queryKey: queryKeys.instructor.materials(cohortId, page),
    queryFn: () => listCohortMaterials(cohortId, page, 20),
  });

  const uploadMutation = useMutation({
    mutationFn: () => {
      if (!file) throw new Error("File is required");
      return uploadCohortMaterial(cohortId, {
        title: title.trim(),
        description: description.trim() || undefined,
        type,
        file,
      });
    },
    onSuccess: () => {
      setTitle("");
      setDescription("");
      setFile(null);
      setShowUpload(false);
      setErrorBanner(null);
      void queryClient.invalidateQueries({
        queryKey: ["instructor", "cohorts", cohortId, "materials"],
      });
    },
    onError: (err) => {
      setErrorBanner(isApiRequestError(err) ? err.message : tCommon("error"));
    },
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!editing) throw new Error("No material selected");
      return updateMaterial(editing.id, {
        title: editTitle.trim(),
        description: editDescription.trim() || null,
        type: editType,
        displayOrder: Number(editOrder) || 0,
      });
    },
    onSuccess: () => {
      setEditing(null);
      setErrorBanner(null);
      void queryClient.invalidateQueries({
        queryKey: ["instructor", "cohorts", cohortId, "materials"],
      });
    },
    onError: (err) => {
      setErrorBanner(isApiRequestError(err) ? err.message : tCommon("error"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteMaterial(id),
    onSuccess: () => {
      setErrorBanner(null);
      void queryClient.invalidateQueries({
        queryKey: ["instructor", "cohorts", cohortId, "materials"],
      });
    },
    onError: (err) => {
      setErrorBanner(isApiRequestError(err) ? err.message : tCommon("error"));
    },
  });

  function startEdit(item: MaterialDto) {
    setEditing(item);
    setEditTitle(item.title ?? "");
    setEditDescription(item.description ?? "");
    setEditType(item.type);
    setEditOrder(item.displayOrder);
  }

  function handleUploadSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !file) return;
    uploadMutation.mutate();
  }

  function handleEditSubmit(e: FormEvent) {
    e.preventDefault();
    if (!editTitle.trim()) return;
    updateMutation.mutate();
  }

  function renderTypeIcon(materialType: MaterialType) {
    if (materialType === MaterialType.Slides) {
      return <Presentation className="h-4 w-4 text-track-design" aria-hidden="true" />;
    }
    if (materialType === MaterialType.Code) {
      return <FileCode2 className="h-4 w-4 text-track-ai" aria-hidden="true" />;
    }
    return <FileText className="h-4 w-4 text-eleven-emerald" aria-hidden="true" />;
  }

  return (
    <div className="space-y-5 text-start">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-foreground">{t("title")}</h1>
        <Button
          type="button"
          variant="primary"
          onClick={() => setShowUpload((s) => !s)}
        >
          {showUpload ? (
            <X className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Plus className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{showUpload ? tCommon("cancel") : t("uploadNew")}</span>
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

      {/* Upload Form */}
      {showUpload && (
        <form
          onSubmit={handleUploadSubmit}
          className="space-y-4 rounded-xl border border-border bg-card p-5"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="mat-title"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                {t("fieldTitle")}
              </label>
              <input
                id="mat-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>

            <div>
              <label
                htmlFor="mat-type"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                {t("fieldType")}
              </label>
              <select
                id="mat-type"
                value={type}
                onChange={(e) => setType(Number(e.target.value) as MaterialType)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value={MaterialType.Document}>{t("types.1")}</option>
                <option value={MaterialType.Slides}>{t("types.2")}</option>
                <option value={MaterialType.Code}>{t("types.3")}</option>
                <option value={MaterialType.Other}>{t("types.4")}</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="mat-desc"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              {t("fieldDescription")}
            </label>
            <textarea
              id="mat-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div>
            <label
              htmlFor="mat-file"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              {t("fieldFile")}
            </label>
            <input
              id="mat-file"
              type="file"
              required
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                if (f) {
                  const err = validateDocumentUpload(f);
                  if (err) {
                    setErrorBanner(err);
                    setFile(null);
                    e.target.value = "";
                    return;
                  }
                  setErrorBanner(null);
                }
                setFile(f);
              }}
              className="block w-full text-sm text-muted-foreground file:me-3 file:rounded-lg file:border-0 file:bg-eleven-emerald file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-eleven-emerald/90"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="submit"
              variant="primary"
              disabled={uploadMutation.isPending || !file || !title.trim()}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>
                {uploadMutation.isPending
                  ? tCommon("loading")
                  : t("uploadButton")}
              </span>
            </Button>
          </div>
        </form>
      )}

      {/* Edit Panel */}
      {editing && (
        <form
          onSubmit={handleEditSubmit}
          className="space-y-4 rounded-xl border border-eleven-emerald/50 bg-card p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              {tCommon("edit")}: {editing.title}
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label={tCommon("cancel")}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label
                htmlFor="edit-mat-title"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                {t("fieldTitle")}
              </label>
              <input
                id="edit-mat-title"
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="edit-mat-type"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                {t("fieldType")}
              </label>
              <select
                id="edit-mat-type"
                value={editType}
                onChange={(e) =>
                  setEditType(Number(e.target.value) as MaterialType)
                }
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value={MaterialType.Document}>{t("types.1")}</option>
                <option value={MaterialType.Slides}>{t("types.2")}</option>
                <option value={MaterialType.Code}>{t("types.3")}</option>
                <option value={MaterialType.Other}>{t("types.4")}</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-mat-order"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                {t("fieldOrder")}
              </label>
              <input
                id="edit-mat-order"
                type="number"
                min={0}
                value={editOrder}
                onChange={(e) => setEditOrder(Number(e.target.value))}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-mat-desc"
              className="mb-1 block text-xs font-medium text-foreground"
            >
              {t("fieldDescription")}
            </label>
            <textarea
              id="edit-mat-desc"
              rows={2}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditing(null)}
            >
              {tCommon("cancel")}
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending
                ? tCommon("loading")
                : t("saveChanges")}
            </Button>
          </div>
        </form>
      )}

      {/* Materials Table */}
      {materialsQuery.isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-16 animate-pulse rounded-xl border border-border bg-card"
            />
          ))}
        </div>
      ) : materialsQuery.isError ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive"
        >
          {isApiRequestError(materialsQuery.error)
            ? materialsQuery.error.message
            : tCommon("error")}
        </div>
      ) : materialsQuery.data?.items.length ? (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-start">{t("fieldTitle")}</th>
                <th className="px-4 py-3 text-start">{t("fieldType")}</th>
                <th className="px-4 py-3 text-start">{t("fieldOrder")}</th>
                <th className="px-4 py-3 text-end">{tCommon("edit")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {materialsQuery.data.items.map((item) => (
                <tr key={item.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 shrink-0">
                        {renderTypeIcon(item.type)}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground">
                          {item.title}
                        </p>
                        {item.description && (
                          <p className="text-xs text-muted-foreground">
                            {item.description}
                          </p>
                        )}
                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                          {item.originalFileName} · {formatBytes(item.sizeBytes)} ·{" "}
                          {formatCairoDateTime(item.createdAt, locale)}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-foreground">
                    {t(`types.${item.type}`)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">
                    {item.displayOrder}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      {item.fileUrl && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={downloadingUrl === item.fileUrl}
                          onClick={() =>
                            void downloadFile(
                              item.fileUrl!,
                              item.originalFileName
                            )
                          }
                          aria-label={t("download")}
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => startEdit(item)}
                        aria-label={tCommon("edit")}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={deleteMutation.isPending}
                        onClick={() => {
                          if (window.confirm(t("deleteConfirm"))) {
                            deleteMutation.mutate(item.id);
                          }
                        }}
                        aria-label={tCommon("delete")}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {materialsQuery.data.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!materialsQuery.data.hasPreviousPage}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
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
                onClick={() => setPage((p) => p + 1)}
              >
                {tCommon("next")}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <h2 className="text-base font-bold text-foreground">
            {t("emptyTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("emptyDesc")}</p>
        </div>
      )}
    </div>
  );
}
