"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ImagePlus, Plus, Trash2, X } from "lucide-react";
import { queryKeys } from "@/lib/api/query-keys";
import {
  createAdminInstructor,
  deleteAdminInstructor,
  listAdminInstructors,
  uploadInstructorPhoto,
} from "@/lib/api/endpoints/admin";
import { formatApiError } from "@/lib/api/errors";
import { PERMISSIONS } from "@/lib/auth/rbac";
import { validateImageUpload } from "@/lib/validation/files";
import { PermissionGate } from "@/components/shared/permission-gate";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { Button } from "@/components/ui/button";

export default function AdminInstructorsPage() {
  const t = useTranslations("admin.catalog");
  const tCommon = useTranslations("common");
  const queryClient = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [specAr, setSpecAr] = useState("");
  const [specEn, setSpecEn] = useState("");
  const [page, setPage] = useState(1);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const query = useQuery({
    queryKey: queryKeys.admin.instructors({ page }),
    queryFn: () => listAdminInstructors(page, 24),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createAdminInstructor({
        isActive: true,
        translations: [
          {
            languageCode: "ar",
            name: nameAr.trim(),
            specialization: specAr.trim() || null,
          },
          ...(nameEn.trim()
            ? [
                {
                  languageCode: "en",
                  name: nameEn.trim(),
                  specialization: specEn.trim() || null,
                },
              ]
            : []),
        ],
      }),
    onSuccess: () => {
      setShowForm(false);
      setNameAr("");
      setNameEn("");
      setSpecAr("");
      setSpecEn("");
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "instructors"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const photoMutation = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) =>
      uploadInstructorPhoto(id, file),
    onSuccess: () => {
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
    createMutation.mutate();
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
            onClick={() => setShowForm((s) => !s)}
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
          className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-5 sm:grid-cols-5"
        >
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
            placeholder="Specialization (EN)"
            value={specEn}
            onChange={(e) => setSpecEn(e.target.value)}
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
          />
          <Button
            type="submit"
            variant="primary"
            disabled={createMutation.isPending}
          >
            {tCommon("save")}
          </Button>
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
                <h2 className="font-bold text-foreground">{ar?.name}</h2>
                {en?.name && (
                  <p className="text-xs text-muted-foreground">{en.name}</p>
                )}
                {ar?.specialization && (
                  <p className="mt-1 text-xs font-medium text-eleven-emerald">
                    {ar.specialization}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-border pt-3">
                <PermissionGate permission={PERMISSIONS.INSTRUCTORS_WRITE}>
                  <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-medium hover:border-eleven-emerald">
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span>{t("uploadPhoto")}</span>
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
                            photoMutation.mutate({ id: inst.id, file: f });
                          }
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                </PermissionGate>
                <PermissionGate permission={PERMISSIONS.INSTRUCTORS_DELETE}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteMutation.mutate(inst.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </PermissionGate>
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
