"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ImageOff, ImagePlus, RefreshCw, Trash2, X, ZoomIn } from "lucide-react";
import { PermissionGate } from "@/components/shared/permission-gate";
import { buildFileUrl } from "@/lib/api/client";
import {
  deleteCourseThumbnail,
  deleteInstructorPhoto,
  uploadCourseThumbnail,
  uploadInstructorPhoto,
} from "@/lib/api/endpoints/admin";
import { formatApiError } from "@/lib/api/errors";
import { PERMISSIONS } from "@/lib/auth/rbac";
import { validateImageUpload } from "@/lib/validation/files";
import type { AdminCourseDto, AdminInstructorDto } from "@/types/admin";

function fileName(path: string) {
  const name = path.split(/[?#]/)[0].split("/").pop() ?? "";
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}

function ImagePreview({ src, name }: { src: string; name: string }) {
  const t = useTranslations("admin.catalog");
  const dialog = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-muted" title={t("imageUnavailable")}>
        <ImageOff role="img" aria-label={t("imageUnavailable")} className="size-5" />
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        className="group relative size-12 shrink-0 cursor-zoom-in overflow-hidden rounded-lg border border-border bg-muted focus-visible:ring-2"
        aria-label={t("previewImage", { name })}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <Image src={src} alt="" fill unoptimized className="object-cover" onError={() => setFailed(true)} />
        <span className="absolute inset-0 grid place-items-center bg-black/45 text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
          <ZoomIn className="size-5" aria-hidden />
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-label={name}
        className="m-auto w-[min(92vw,64rem)] rounded-xl bg-card text-foreground backdrop:bg-black/80"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-2">
          <bdi className="truncate text-sm font-medium">{name}</bdi>
          <button
            type="button"
            aria-label={t("closePreview")}
            className="shrink-0 cursor-pointer rounded-lg p-2 hover:bg-muted"
            onClick={() => dialog.current?.close()}
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="relative h-[75dvh] bg-black">
          <Image src={src} alt={name} fill unoptimized className="object-contain" />
        </div>
      </dialog>
    </>
  );
}

type CatalogImageProps = { course: AdminCourseDto } | { instructor: AdminInstructorDto };

export function CatalogImage(props: CatalogImageProps) {
  const t = useTranslations("admin.catalog");
  const queryClient = useQueryClient();
  const [percent, setPercent] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const isCourse = "course" in props;
  const key = isCourse ? props.course.thumbnailKey : props.instructor.photoKey;
  const url = isCourse ? props.course.thumbnailUrl : props.instructor.photoUrl;
  const permission = isCourse ? PERMISSIONS.COURSES_WRITE : PERMISSIONS.INSTRUCTORS_WRITE;

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const upload = useMutation({
    mutationFn: async (file: File) => {
      if (isCourse) await uploadCourseThumbnail(props.course.id, file, setPercent);
      else await uploadInstructorPhoto(props.instructor.id, file, setPercent);
    },
    onSuccess: () => {
      remove.reset();
      void queryClient.invalidateQueries({
        queryKey: ["admin", isCourse ? "courses" : "instructors"],
      });
    },
    onError: () => setPreview(null),
  });

  const remove = useMutation({
    mutationFn: async () => {
      if (isCourse) await deleteCourseThumbnail(props.course.id);
      else await deleteInstructorPhoto(props.instructor.id);
    },
    onSuccess: () => {
      setPreview(null);
      setValidationError(null);
      upload.reset();
      void queryClient.invalidateQueries({
        queryKey: ["admin", isCourse ? "courses" : "instructors"],
      });
    },
  });

  const src = preview || buildFileUrl(url || key);
  const hasImage = Boolean(src);
  const name = preview && upload.variables ? upload.variables.name : fileName(key || url || "");
  const label = hasImage
    ? t(isCourse ? "changeThumbnail" : "changePhoto")
    : t(isCourse ? "uploadThumbnail" : "uploadPhoto");
  const isBusy = upload.isPending || remove.isPending;

  return (
    <div className="flex min-w-0 flex-col items-start gap-2 text-xs">
      {src && (
        <div className="flex w-full items-center gap-2">
          <ImagePreview key={src} src={src} name={name} />
          <bdi className="min-w-0 break-all text-muted-foreground">{name}</bdi>
        </div>
      )}
      <PermissionGate permission={permission}>
        <div className="flex flex-wrap items-center gap-1.5">
          <label className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-border bg-background px-2.5 font-medium hover:border-eleven-emerald focus-within:ring-2 has-disabled:cursor-wait has-disabled:opacity-60">
            {hasImage ? (
              <RefreshCw className="size-3.5 shrink-0" />
            ) : (
              <ImagePlus className="size-3.5 shrink-0" />
            )}
            <span>{label}</span>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              className="sr-only"
              disabled={isBusy}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                const error = validateImageUpload(file);
                setValidationError(error);
                if (error) return;
                remove.reset();
                setPreview(URL.createObjectURL(file));
                setPercent(0);
                upload.mutate(file);
              }}
            />
          </label>

          {hasImage && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => remove.mutate()}
              aria-label={t("deleteImage")}
              title={t("deleteImage")}
              className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-destructive/40 bg-destructive/10 px-2.5 font-medium text-destructive transition hover:bg-destructive/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive disabled:cursor-wait disabled:opacity-60"
            >
              <Trash2 className="size-3.5 shrink-0" />
              <span>{t("deleteImage")}</span>
            </button>
          )}
        </div>

        <div role="status" className="w-full break-words empty:hidden">
          {validationError ? (
            <span className="text-destructive">{validationError}</span>
          ) : upload.isPending ? (
            <>
              <progress className="block w-full accent-eleven-emerald" aria-label={label} max={100} value={percent} />
              {percent === 100 ? t("confirmingUpload") : t("uploading", { percent })}
            </>
          ) : remove.isPending ? (
            <span className="text-muted-foreground">{t("deletingImage")}</span>
          ) : upload.isSuccess ? (
            <span className="text-eleven-emerald">{t("uploaded")}</span>
          ) : remove.isSuccess ? (
            <span className="text-eleven-emerald">{t("imageDeleted")}</span>
          ) : upload.isError ? (
            <span className="text-destructive">
              {t("uploadFailed")} — <bdi className="break-all">{upload.variables.name}</bdi>
              <span className="block">{formatApiError(upload.error)}</span>
            </span>
          ) : remove.isError ? (
            <span className="text-destructive">
              {t("deleteImageFailed")}
              <span className="block">{formatApiError(remove.error)}</span>
            </span>
          ) : null}
        </div>
      </PermissionGate>
    </div>
  );
}
