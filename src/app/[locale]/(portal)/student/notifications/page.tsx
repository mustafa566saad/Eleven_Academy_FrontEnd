"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS } from "@/lib/auth/rbac";
import { NotificationType } from "@/types/enums";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Bell, CheckCheck, Megaphone } from "lucide-react";
import { queryKeys } from "@/lib/api/query-keys";
import {
  getMyAnnouncements,
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/api/endpoints/student";
import { formatCairoDateTime } from "@/lib/format/datetime";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { Button } from "@/components/ui/button";

export default function StudentNotificationsPage() {
  const admin = usePathname().startsWith("/admin/");
  const { hasPermission, hasRole } = useAuth();
  const labels = useTranslations("admissions");
  const t = useTranslations("student.notifications");
  const locale = useLocale();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<"inbox" | "announcements">("inbox");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [notifPage, setNotifPage] = useState(1);
  const [annPage, setAnnPage] = useState(1);

  const notificationsQuery = useQuery({
    queryKey: queryKeys.student.notifications({ unreadOnly, page: notifPage }),
    queryFn: () =>
      getMyNotifications({
        isRead: unreadOnly ? false : undefined,
        page: notifPage,
        pageSize: 20,
      }),
    enabled: tab === "inbox",
  });

  const announcementsQuery = useQuery({
    queryKey: queryKeys.student.announcements(annPage),
    queryFn: () => getMyAnnouncements({ page: annPage, pageSize: 20 }),
    enabled: tab === "announcements",
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["me", "notifications"] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["me", "notifications"] });
    },
  });

  return (
    <div className="space-y-5 text-start">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("inbox")}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold cursor-pointer ${
              tab === "inbox"
                ? "bg-eleven-emerald text-white"
                : "border border-border bg-card text-foreground"
            }`}
          >
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("inboxTab")}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("announcements")}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold cursor-pointer ${
              tab === "announcements"
                ? "bg-eleven-emerald text-white"
                : "border border-border bg-card text-foreground"
            }`}
          >
            <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("announcementsTab")}</span>
          </button>
        </div>
      </div>

      {tab === "inbox" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(e) => setUnreadOnly(e.target.checked)}
              />
              <span>{t("unreadOnly")}</span>
            </label>

            {(notificationsQuery.data?.unreadCount ?? 0) > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={markAllMutation.isPending}
                onClick={() => markAllMutation.mutate()}
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("markAllRead")}</span>
              </Button>
            )}
          </div>

          {notificationsQuery.isLoading ? (
            <div className="h-40 animate-pulse rounded-xl border border-border bg-card" />
          ) : notificationsQuery.data?.items?.length ? (
            <div className="space-y-2.5">
              {notificationsQuery.data.items.map((item) => (
                <div
                  key={item.id}
                  className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border p-4 ${
                    item.isRead
                      ? "border-border bg-card"
                      : "border-eleven-emerald/50 bg-eleven-emerald/5"
                  }`}
                >
                  <div className="space-y-1">
                    <h2 className="text-sm font-bold text-foreground">
                      {item.title}
                    </h2>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {item.message}
                    </p>
                    {item.type === NotificationType.Admission &&
                      item.relatedEntityId &&
                      (admin
                        ? hasPermission(PERMISSIONS.ADMISSIONS_READ)
                        : hasRole("Student")) && (
                        <Link
                          className="inline-block py-3 text-sm font-bold text-eleven-mint"
                          onClick={() => {
                            if (!item.isRead) markReadMutation.mutate(item.id);
                          }}
                          href={
                            (admin ? "/admin" : "/student") +
                            "/enrollment-requests/" +
                            item.relatedEntityId
                          }
                        >
                          {labels("details")}
                        </Link>
                      )}
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      {formatCairoDateTime(item.createdAt, locale)}
                    </p>
                  </div>

                  {!item.isRead && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={markReadMutation.isPending}
                      onClick={() => markReadMutation.mutate(item.id)}
                    >
                      {t("markRead")}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
              {t("emptyInbox")}
            </div>
          )}
          {notificationsQuery.data &&
            notificationsQuery.data.totalPages > 1 && (
              <PaginationBar
                page={notificationsQuery.data.page}
                totalPages={notificationsQuery.data.totalPages}
                hasPreviousPage={notificationsQuery.data.page > 1}
                hasNextPage={
                  notificationsQuery.data.page <
                  notificationsQuery.data.totalPages
                }
                onPageChange={setNotifPage}
              />
            )}
        </div>
      )}

      {tab === "announcements" && (
        <div className="space-y-3">
          {announcementsQuery.isLoading ? (
            <div className="h-40 animate-pulse rounded-xl border border-border bg-card" />
          ) : announcementsQuery.data?.items.length ? (
            announcementsQuery.data.items.map((ann) => (
              <article
                key={ann.id}
                className="rounded-xl border border-border bg-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-foreground">
                    {ann.title}
                  </h2>
                  {ann.publishedAt && (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {formatCairoDateTime(ann.publishedAt, locale)}
                    </span>
                  )}
                </div>
                {ann.body && (
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {ann.body}
                  </p>
                )}
              </article>
            ))
          ) : (
            <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
              {t("emptyAnnouncements")}
            </div>
          )}
          {announcementsQuery.data && (
            <PaginationBar
              page={announcementsQuery.data.page}
              totalPages={announcementsQuery.data.totalPages}
              hasPreviousPage={announcementsQuery.data.hasPreviousPage}
              hasNextPage={announcementsQuery.data.hasNextPage}
              onPageChange={setAnnPage}
            />
          )}
        </div>
      )}
    </div>
  );
}
