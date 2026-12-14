"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Send, Trash2 } from "lucide-react";
import {
  createAdminAnnouncement,
  deleteAdminAnnouncement,
  listAdminAnnouncements,
  listAdminCohorts,
  listAdminRoles,
  publishAdminAnnouncement,
} from "@/lib/api/endpoints/admin";
import { formatApiError } from "@/lib/api/errors";
import { formatCairoDateTime } from "@/lib/format/datetime";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS } from "@/lib/auth/rbac";
import { AnnouncementAudienceType } from "@/types/enums";
import { PermissionGate } from "@/components/shared/permission-gate";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { Button } from "@/components/ui/button";

export default function AdminAnnouncementsPage() {
  const t = useTranslations("admin.announcements");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { hasPermission, hasAnyPermission } = useAuth();
  const canReadAnnouncements = hasAnyPermission([
    PERMISSIONS.ANNOUNCEMENTS_READ,
    PERMISSIONS.ANNOUNCEMENTS_WRITE,
  ]);
  const canReadCohorts = hasPermission(PERMISSIONS.COHORTS_READ);
  const canReadRoles = hasAnyPermission([
    PERMISSIONS.ROLES_MANAGE,
    PERMISSIONS.USERS_READ,
  ]);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audienceType, setAudienceType] = useState<AnnouncementAudienceType>(
    AnnouncementAudienceType.All
  );
  const [audienceCohortId, setAudienceCohortId] = useState("");
  const [audienceRoleName, setAudienceRoleName] = useState("");
  const [publishBanner, setPublishBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const listQuery = useQuery({
    queryKey: ["admin", "announcements", page],
    queryFn: () => listAdminAnnouncements(page, 20),
    enabled: canReadAnnouncements,
  });

  const cohortsQuery = useQuery({
    queryKey: ["admin", "cohorts", "announcement-target"],
    queryFn: () => listAdminCohorts(1, 50),
    enabled: audienceType === AnnouncementAudienceType.Cohort && canReadCohorts,
  });

  const rolesQuery = useQuery({
    queryKey: ["admin", "roles", "announcement-target"],
    queryFn: listAdminRoles,
    enabled: audienceType === AnnouncementAudienceType.Role && canReadRoles,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createAdminAnnouncement({
        title: title.trim(),
        body: body.trim(),
        audienceType,
        audienceCohortId:
          audienceType === AnnouncementAudienceType.Cohort
            ? audienceCohortId || null
            : null,
        audienceRoleName:
          audienceType === AnnouncementAudienceType.Role
            ? audienceRoleName || null
            : null,
      }),
    onSuccess: () => {
      setTitle("");
      setBody("");
      setAudienceCohortId("");
      setAudienceRoleName("");
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "announcements"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const publishMutation = useMutation({
    mutationFn: (id: string) => publishAdminAnnouncement(id),
    onSuccess: (res) => {
      setPublishBanner(t("sentTo", { count: res.recipientsCount }));
      void queryClient.invalidateQueries({ queryKey: ["admin", "announcements"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAdminAnnouncement(id),
    onSuccess: () => {
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "announcements"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  return (
    <div className="space-y-5 text-start">
      <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>

      {errorBanner && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {errorBanner}
        </div>
      )}

      {publishBanner && (
        <div className="rounded-lg border border-eleven-emerald/40 bg-eleven-emerald/10 px-4 py-3 text-sm text-eleven-emerald">
          {publishBanner}
        </div>
      )}

      <PermissionGate permission={PERMISSIONS.ANNOUNCEMENTS_WRITE}>
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!title.trim() || !body.trim()) return;
            if (
              audienceType === AnnouncementAudienceType.Cohort &&
              !audienceCohortId
            ) {
              setErrorBanner("Please select a target cohort.");
              return;
            }
            if (
              audienceType === AnnouncementAudienceType.Role &&
              !audienceRoleName
            ) {
              setErrorBanner("Please select a target role.");
              return;
            }
            setErrorBanner(null);
            createMutation.mutate();
          }}
          className="space-y-3 rounded-xl border border-border bg-card p-5"
        >
          <h2 className="text-base font-bold text-foreground">{t("create")}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm sm:col-span-2"
            />
            <select
              value={audienceType}
              onChange={(e) => {
                setAudienceType(
                  Number(e.target.value) as AnnouncementAudienceType
                );
                setAudienceCohortId("");
                setAudienceRoleName("");
              }}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value={AnnouncementAudienceType.All}>All Users</option>
              <option value={AnnouncementAudienceType.Cohort}>Cohort</option>
              <option value={AnnouncementAudienceType.Role}>Role</option>
            </select>
          </div>
          {audienceType === AnnouncementAudienceType.Cohort && (
            <select
              required
              value={audienceCohortId}
              onChange={(e) => setAudienceCohortId(e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="">Select target cohort...</option>
              {(cohortsQuery.data?.items ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code}
                </option>
              ))}
            </select>
          )}
          {audienceType === AnnouncementAudienceType.Role && (
            <select
              required
              value={audienceRoleName}
              onChange={(e) => setAudienceRoleName(e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="">Select target role...</option>
              {(rolesQuery.data ?? []).map((r) => (
                <option key={r.id} value={r.name ?? ""}>
                  {r.name}
                </option>
              ))}
            </select>
          )}
          <textarea
            required
            rows={3}
            placeholder="Announcement body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              disabled={createMutation.isPending}
            >
              {tCommon("save")}
            </Button>
          </div>
        </form>
      </PermissionGate>

      <div className="space-y-3">
        {(listQuery.data?.items ?? []).map((ann) => (
          <div
            key={ann.id}
            className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border bg-card p-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-foreground">{ann.title}</h3>
                <span
                  className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                    ann.isPublished
                      ? "bg-eleven-emerald/15 text-eleven-emerald"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {ann.isPublished ? t("published") : t("draft")}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{ann.body}</p>
              <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                {formatCairoDateTime(ann.createdAt, locale)}
              </p>
            </div>

            <PermissionGate permission={PERMISSIONS.ANNOUNCEMENTS_WRITE}>
              <div className="flex items-center gap-2">
                {!ann.isPublished && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={publishMutation.isPending}
                    onClick={() => publishMutation.mutate(ann.id)}
                  >
                    <Send className="h-3.5 w-3.5 rtl:scale-x-[-1]" />
                    <span>{t("publish")}</span>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(ann.id)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            </PermissionGate>
          </div>
        ))}
      </div>

      {listQuery.data && (
        <PaginationBar
          page={listQuery.data.page}
          totalPages={listQuery.data.totalPages}
          hasPreviousPage={listQuery.data.hasPreviousPage}
          hasNextPage={listQuery.data.hasNextPage}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
