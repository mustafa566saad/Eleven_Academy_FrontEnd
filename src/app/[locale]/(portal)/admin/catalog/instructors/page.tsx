"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { queryKeys } from "@/lib/api/query-keys";
import {
  createAdminInstructor,
  deleteAdminInstructor,
  listAdminInstructors,
  updateAdminInstructor,
} from "@/lib/api/endpoints/admin";
import { formatApiError } from "@/lib/api/errors";
import { PERMISSIONS } from "@/lib/auth/rbac";
import type { AdminInstructorDto } from "@/types/admin";
import { CatalogImage } from "@/components/portal/catalog-image";
import { PermissionGate } from "@/components/shared/permission-gate";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { Button } from "@/components/ui/button";

export default function AdminInstructorsPage() {
  const t = useTranslations("admin.catalog");
  const tCommon = useTranslations("common");
  const queryClient = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [editingInstructor, setEditingInstructor] =
    useState<AdminInstructorDto | null>(null);
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [specAr, setSpecAr] = useState("");
  const [specEn, setSpecEn] = useState("");
  const [bioAr, setBioAr] = useState("");
  const [bioEn, setBioEn] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [page, setPage] = useState(1);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const query = useQuery({
    queryKey: queryKeys.admin.instructors({ page }),
    queryFn: () => listAdminInstructors(page, 24),
  });

  function resetForm() {
    setShowForm(false);
    setEditingInstructor(null);
    setNameAr("");
    setNameEn("");
    setSpecAr("");
    setSpecEn("");
    setBioAr("");
    setBioEn("");
    setIsActive(true);
    setErrorBanner(null);
  }

  function startEditInstructor(inst: AdminInstructorDto) {
    const ar = inst.translations?.find((tr) => tr.languageCode === "ar");
    const en = inst.translations?.find((tr) => tr.languageCode === "en");
    setEditingInstructor(inst);
    setNameAr(ar?.name ?? "");
    setNameEn(en?.name ?? "");
    setSpecAr(ar?.specialization ?? "");
    setSpecEn(en?.specialization ?? "");
    setBioAr(ar?.bio ?? "");
    setBioEn(en?.bio ?? "");
    setIsActive(inst.isActive);
    setErrorBanner(null);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      const translations = [
        {
          languageCode: "ar",
          name: nameAr.trim(),
          specialization: specAr.trim() || null,
          bio: bioAr.trim() || null,
        },
        ...(nameEn.trim()
          ? [
              {
                languageCode: "en",
                name: nameEn.trim(),
                specialization: specEn.trim() || null,
                bio: bioEn.trim() || null,
              },
            ]
          : []),
      ];

      if (editingInstructor) {
        return updateAdminInstructor(editingInstructor.id, {
          userId: editingInstructor.userId,
          displayOrder: editingInstructor.displayOrder,
          isActive,
          translations,
        });
      }

      return createAdminInstructor({
        isActive,
        translations,
      });
    },
    onSuccess: () => {
      resetForm();
      void queryClient.invalidateQueries({ queryKey: ["admin", "instructors"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAdminInstructor(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "instructors"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!nameAr.trim()) return;
    saveMutation.mutate();
  }

  return (
    <div className="space-y-5 text-start">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">
          {t("instructorsTitle")}
        </h1>
        <PermissionGate permission={PERMISSIONS.INSTRUCTORS_WRITE}>
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              if (showForm) {
                resetForm();
              } else {
                setEditingInstructor(null);
                setShowForm(true);
              }
            }}
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{showForm ? tCommon("cancel") : t("createInstructor")}</span>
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
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">
              {editingInstructor ? t("editInstructor") : t("createInstructor")}
            </h2>
            {editingInstructor && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetForm}
              >
                <X className="h-4 w-4" />
                <span>{tCommon("cancel")}</span>
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              placeholder={t("nameAr")}
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            />
            <input
              type="text"
              placeholder={t("nameEn")}
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            />
            <input
              type="text"
              placeholder={t("specAr")}
              value={specAr}
              onChange={(e) => setSpecAr(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            />
            <input
              type="text"
              placeholder={t("specEn")}
              value={specEn}
              onChange={(e) => setSpecEn(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <textarea
              rows={2}
              placeholder={t("bioAr")}
              value={bioAr}
              onChange={(e) => setBioAr(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              placeholder={t("bioEn")}
              value={bioEn}
              onChange={(e) => setBioEn(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              <span>{t("active")}</span>
            </label>

            <Button
              type="submit"
              variant="primary"
              disabled={saveMutation.isPending}
            >
              {tCommon("save")}
            </Button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(query.data?.items ?? []).map((inst) => {
          const ar = inst.translations?.find((tr) => tr.languageCode === "ar");
          const en = inst.translations?.find((tr) => tr.languageCode === "en");
          return (
            <div
              key={inst.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-bold text-foreground">{ar?.name}</h2>
                    {en?.name && (
                      <p className="text-xs text-muted-foreground">{en.name}</p>
                    )}
                  </div>
                  <span
                    className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-semibold ${
                      inst.isActive
                        ? "bg-eleven-emerald/15 text-eleven-emerald"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {inst.isActive ? t("active") : t("inactive")}
                  </span>
                </div>

                {ar?.specialization && (
                  <p className="mt-1.5 text-xs font-medium text-eleven-emerald">
                    {ar.specialization}
                  </p>
                )}
                {en?.specialization && (
                  <p className="text-xs text-muted-foreground">
                    {en.specialization}
                  </p>
                )}
                {ar?.bio && (
                  <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                    {ar.bio}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-end justify-between gap-2 border-t border-border pt-3">
                <CatalogImage instructor={inst} />
                <div className="flex shrink-0 items-center gap-1">
                  <PermissionGate permission={PERMISSIONS.INSTRUCTORS_WRITE}>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => startEditInstructor(inst)}
                      aria-label={tCommon("edit")}
                      title={t("editInstructor")}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  </PermissionGate>
                  <PermissionGate permission={PERMISSIONS.INSTRUCTORS_DELETE}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteMutation.mutate(inst.id)}
                      aria-label={tCommon("delete")}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </PermissionGate>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {query.data && (
        <PaginationBar
          page={query.data.page}
          totalPages={query.data.totalPages}
          hasPreviousPage={query.data.hasPreviousPage}
          hasNextPage={query.data.hasNextPage}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
