"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RemoteImage } from "@/components/shared/remote-image";
import { useTranslations } from "next-intl";
import { ImagePlus, Trash2 } from "lucide-react";
import {
  createAdminFaq,
  createAdminSiteSetting,
  createAdminTestimonial,
  deleteAdminFaq,
  deleteAdminGalleryImage,
  deleteAdminTestimonial,
  listAdminFaq,
  listAdminGallery,
  listAdminSiteSettings,
  listAdminTestimonials,
  updateAdminSiteSetting,
  uploadAdminGalleryImage,
} from "@/lib/api/endpoints/admin";
import { buildFileUrl } from "@/lib/api/client";
import { formatApiError } from "@/lib/api/errors";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS } from "@/lib/auth/rbac";
import { validateImageUpload } from "@/lib/validation/files";
import { PermissionGate } from "@/components/shared/permission-gate";
import { Button } from "@/components/ui/button";

export default function AdminCmsPage() {
  const t = useTranslations("admin.cms");
  const tCommon = useTranslations("common");
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();

  const canManageSettings = hasPermission(PERMISSIONS.SITE_SETTINGS_MANAGE);
  const canManageFaq = hasPermission(PERMISSIONS.FAQ_MANAGE);
  const canManageTestimonials = hasPermission(PERMISSIONS.TESTIMONIALS_MANAGE);
  const canManageGallery = hasPermission(PERMISSIONS.GALLERY_MANAGE);

  const [tab, setTab] = useState<"settings" | "faq" | "testimonials" | "gallery">(
    "settings"
  );
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Site setting form (supports both POST create and PUT update for existing keys)
  const [editingSettingKey, setEditingSettingKey] = useState<string | null>(
    null
  );
  const [settingKey, setSettingKey] = useState("");
  const [settingAr, setSettingAr] = useState("");
  const [settingEn, setSettingEn] = useState("");

  // FAQ form
  const [faqQAr, setFaqQAr] = useState("");
  const [faqAAr, setFaqAAr] = useState("");
  const [faqQEn, setFaqQEn] = useState("");
  const [faqAEn, setFaqAEn] = useState("");

  // Testimonial form
  const [authorName, setAuthorName] = useState("");
  const [reviewAr, setReviewAr] = useState("");
  const [reviewEn, setReviewEn] = useState("");

  const settingsQuery = useQuery({
    queryKey: ["admin", "cms", "settings"],
    queryFn: listAdminSiteSettings,
    enabled: tab === "settings" && canManageSettings,
  });
  const faqQuery = useQuery({
    queryKey: ["admin", "cms", "faq"],
    queryFn: listAdminFaq,
    enabled: tab === "faq" && canManageFaq,
  });
  const testimonialsQuery = useQuery({
    queryKey: ["admin", "cms", "testimonials"],
    queryFn: listAdminTestimonials,
    enabled: tab === "testimonials" && canManageTestimonials,
  });
  const galleryQuery = useQuery({
    queryKey: ["admin", "cms", "gallery"],
    queryFn: listAdminGallery,
    enabled: tab === "gallery" && canManageGallery,
  });

  const addSettingMutation = useMutation({
    mutationFn: () => {
      const translations = [
        { languageCode: "ar", value: settingAr.trim() },
        ...(settingEn.trim()
          ? [{ languageCode: "en", value: settingEn.trim() }]
          : []),
      ];
      if (editingSettingKey) {
        return updateAdminSiteSetting(editingSettingKey, {
          isPublic: true,
          translations,
        });
      }
      return createAdminSiteSetting({
        key: settingKey.trim(),
        isPublic: true,
        translations,
      });
    },
    onSuccess: () => {
      setEditingSettingKey(null);
      setSettingKey("");
      setSettingAr("");
      setSettingEn("");
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "cms", "settings"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const addFaqMutation = useMutation({
    mutationFn: () =>
      createAdminFaq({
        isPublished: true,
        translations: [
          { languageCode: "ar", question: faqQAr.trim(), answer: faqAAr.trim() },
          ...(faqQEn.trim() && faqAEn.trim()
            ? [{ languageCode: "en", question: faqQEn.trim(), answer: faqAEn.trim() }]
            : []),
        ],
      }),
    onSuccess: () => {
      setFaqQAr("");
      setFaqAAr("");
      setFaqQEn("");
      setFaqAEn("");
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "cms", "faq"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const delFaqMutation = useMutation({
    mutationFn: (id: string) => deleteAdminFaq(id),
    onSuccess: () => {
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "cms", "faq"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const addTestimonialMutation = useMutation({
    mutationFn: () =>
      createAdminTestimonial({
        authorName: authorName.trim(),
        isPublished: true,
        translations: [
          { languageCode: "ar", content: reviewAr.trim() },
          ...(reviewEn.trim()
            ? [{ languageCode: "en", content: reviewEn.trim() }]
            : []),
        ],
      }),
    onSuccess: () => {
      setAuthorName("");
      setReviewAr("");
      setReviewEn("");
      void queryClient.invalidateQueries({
        queryKey: ["admin", "cms", "testimonials"],
      });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const delTestimonialMutation = useMutation({
    mutationFn: (id: string) => deleteAdminTestimonial(id),
    onSuccess: () => {
      setErrorBanner(null);
      void queryClient.invalidateQueries({
        queryKey: ["admin", "cms", "testimonials"],
      });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const uploadGalleryMutation = useMutation({
    mutationFn: (file: File) => uploadAdminGalleryImage(file),
    onSuccess: () => {
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "cms", "gallery"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const delGalleryMutation = useMutation({
    mutationFn: (id: string) => deleteAdminGalleryImage(id),
    onSuccess: () => {
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "cms", "gallery"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  return (
    <div className="space-y-5 text-start">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>
        <div className="flex flex-wrap gap-1.5">
          {(["settings", "faq", "testimonials", "gallery"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`h-9 rounded-lg px-3 text-xs font-semibold cursor-pointer ${
                tab === k
                  ? "bg-eleven-emerald text-white"
                  : "border border-border bg-card text-foreground"
              }`}
            >
              {t(`${k}Tab`)}
            </button>
          ))}
        </div>
      </div>

      {errorBanner && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {errorBanner}
        </div>
      )}

      {/* Site Settings */}
      {tab === "settings" && (
        <PermissionGate permission={PERMISSIONS.SITE_SETTINGS_MANAGE}>
          <div className="space-y-4">
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                addSettingMutation.mutate();
              }}
              className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-4"
            >
              <input
                type="text"
                required
                dir="ltr"
                disabled={Boolean(editingSettingKey)}
                placeholder="Key (e.g. hero.title)"
                value={settingKey}
                onChange={(e) => setSettingKey(e.target.value)}
                className="h-10 rounded-lg border border-input bg-background px-3 font-mono text-xs disabled:opacity-60"
              />
              <input
                type="text"
                required
                placeholder="Arabic value"
                value={settingAr}
                onChange={(e) => setSettingAr(e.target.value)}
                className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
              />
              <input
                type="text"
                placeholder="English value (optional)"
                value={settingEn}
                onChange={(e) => setSettingEn(e.target.value)}
                className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
              />
              <Button
                type="submit"
                variant="primary"
                disabled={addSettingMutation.isPending}
              >
                {tCommon("save")}
              </Button>
            </form>

            <div className="divide-y divide-border rounded-xl border border-border bg-card">
              {(settingsQuery.data ?? []).map((s) => (
                <div
                  key={s.id}
                  onClick={() => {
                    if (!s.key) return;
                    const ar = s.translations?.find((tr) => tr.languageCode === "ar");
                    const en = s.translations?.find((tr) => tr.languageCode === "en");
                    setEditingSettingKey(s.key);
                    setSettingKey(s.key);
                    setSettingAr(ar?.value ?? s.value ?? "");
                    setSettingEn(en?.value ?? "");
                  }}
                  className="cursor-pointer p-4 text-xs transition hover:bg-muted/30"
                >
                  <span className="font-mono font-bold text-eleven-emerald">
                    {s.key}
                  </span>
                  <p className="mt-1 text-foreground">
                    {s.translations?.map((tr) => `${tr.languageCode}: ${tr.value}`).join(" | ")}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </PermissionGate>
      )}

      {/* FAQ */}
      {tab === "faq" && (
        <PermissionGate permission={PERMISSIONS.FAQ_MANAGE}>
          <div className="space-y-4">
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                addFaqMutation.mutate();
              }}
              className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2"
            >
              <input
                type="text"
                required
                placeholder="Question (AR)"
                value={faqQAr}
                onChange={(e) => setFaqQAr(e.target.value)}
                className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
              />
              <input
                type="text"
                placeholder="Question (EN)"
                value={faqQEn}
                onChange={(e) => setFaqQEn(e.target.value)}
                className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
              />
              <textarea
                required
                rows={2}
                placeholder="Answer (AR)"
                value={faqAAr}
                onChange={(e) => setFaqAAr(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Answer (EN)"
                value={faqAEn}
                onChange={(e) => setFaqAEn(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
              <div className="sm:col-span-2 flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={addFaqMutation.isPending}
                >
                  {tCommon("save")}
                </Button>
              </div>
            </form>

            <div className="divide-y divide-border rounded-xl border border-border bg-card">
              {(faqQuery.data ?? []).map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 p-4 text-sm"
                >
                  <div>
                    <p className="font-bold text-foreground">{item.question}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.answer}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={delFaqMutation.isPending}
                    onClick={() => delFaqMutation.mutate(item.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </PermissionGate>
      )}

      {/* Testimonials */}
      {tab === "testimonials" && (
        <PermissionGate permission={PERMISSIONS.TESTIMONIALS_MANAGE}>
          <div className="space-y-4">
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                addTestimonialMutation.mutate();
              }}
              className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-3"
            >
              <input
                type="text"
                required
                placeholder="Author Name"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Review (AR)"
                value={reviewAr}
                onChange={(e) => setReviewAr(e.target.value)}
                className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Review (EN)"
                  value={reviewEn}
                  onChange={(e) => setReviewEn(e.target.value)}
                  className="h-10 flex-1 rounded-lg border border-input bg-background px-3 text-sm"
                />
                <Button
                  type="submit"
                  variant="primary"
                  disabled={addTestimonialMutation.isPending}
                >
                  {tCommon("save")}
                </Button>
              </div>
            </form>

            <div className="divide-y divide-border rounded-xl border border-border bg-card">
              {(testimonialsQuery.data ?? []).map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 p-4 text-sm"
                >
                  <div>
                    <p className="font-bold text-foreground">{item.authorName}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.content}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={delTestimonialMutation.isPending}
                    onClick={() => delTestimonialMutation.mutate(item.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </PermissionGate>
      )}

      {/* Gallery */}
      {tab === "gallery" && (
        <PermissionGate permission={PERMISSIONS.GALLERY_MANAGE}>
          <div className="space-y-4">
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-eleven-emerald px-4 text-sm font-bold text-white hover:bg-eleven-emerald/90">
              <ImagePlus className="h-4 w-4" />
              <span>{t("uploadImage")}</span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.gif"
                className="sr-only"
                disabled={uploadGalleryMutation.isPending}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const err = validateImageUpload(f, true);
                    if (err) {
                      setErrorBanner(err);
                    } else {
                      setErrorBanner(null);
                      uploadGalleryMutation.mutate(f);
                    }
                  }
                  e.target.value = "";
                }}
              />
            </label>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {(galleryQuery.data ?? []).map((g) => {
                const src = buildFileUrl(g.url ?? g.fileKey);
                return (
                  <div
                    key={g.id}
                    className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-card"
                  >
                    {src && (
                      <RemoteImage
                        src={src}
                        alt="Gallery item"
                        fill
                        sizes="25vw"
                        className="object-cover"
                      />
                    )}
                    <button
                      type="button"
                      disabled={delGalleryMutation.isPending}
                      onClick={() => delGalleryMutation.mutate(g.id)}
                      aria-label={tCommon("delete")}
                      className="absolute end-2 top-2 rounded-lg bg-black/70 p-2 text-white hover:bg-destructive cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </PermissionGate>
      )}
    </div>
  );
}
