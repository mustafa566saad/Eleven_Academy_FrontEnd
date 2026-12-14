"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { queryKeys } from "@/lib/api/query-keys";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS } from "@/lib/auth/rbac";
import { listAdminAuditLogs } from "@/lib/api/endpoints/admin";
import { formatCairoDateTime } from "@/lib/format/datetime";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { Button } from "@/components/ui/button";

export default function AdminAuditLogsPage() {
  const t = useTranslations("admin.auditLogs");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const { hasPermission } = useAuth();
  const canReadAudit = hasPermission(PERMISSIONS.AUDIT_LOGS_READ);

  const [entityName, setEntityName] = useState("");
  const debouncedEntity = useDebouncedValue(entityName, 300);
  const [page, setPage] = useState(1);

  const logsQuery = useQuery({
    queryKey: queryKeys.admin.auditLogs({ entityName: debouncedEntity, page }),
    queryFn: () =>
      listAdminAuditLogs({
        entityName: debouncedEntity.trim() || undefined,
        page,
        pageSize: 25,
      }),
    enabled: canReadAudit,
  });

  return (
    <div className="space-y-5 text-start">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>
        <input
          type="search"
          value={entityName}
          onChange={(e) => {
            setEntityName(e.target.value);
            setPage(1);
          }}
          placeholder={`${t("entity")}...`}
          className="h-10 w-56 rounded-lg border border-input bg-card px-3 text-sm"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-start text-xs">
          <thead className="border-b border-border bg-muted/40 font-semibold text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-start">{t("date")}</th>
              <th className="px-4 py-3 text-start">{t("entity")}</th>
              <th className="px-4 py-3 text-start">{t("action")}</th>
              <th className="px-4 py-3 text-start">{t("actor")}</th>
              <th className="px-4 py-3 text-end">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {(logsQuery.data?.items ?? []).map((log) => (
              <tr key={log.id} className="hover:bg-muted/20">
                <td className="px-4 py-2.5 tabular-nums text-muted-foreground">
                  {formatCairoDateTime(log.occurredAt, locale)}
                </td>
                <td className="px-4 py-2.5 font-mono text-foreground">
                  {log.entityName}
                  {log.entityId ? ` (${log.entityId.slice(0, 8)})` : ""}
                </td>
                <td className="px-4 py-2.5">
                  <span className="rounded bg-muted px-2 py-0.5 font-semibold">
                    {t(`actions.${log.action}`)}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-foreground">
                  {log.changedBy || "System"}
                </td>
                <td className="px-4 py-2.5 text-end font-mono text-muted-foreground">
                  {log.ipAddress || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {logsQuery.data && logsQuery.data.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!logsQuery.data.hasPreviousPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              {tCommon("previous")}
            </Button>
            <span className="text-muted-foreground tabular-nums">
              {tCommon("pageOf", {
                page: logsQuery.data.page,
                total: logsQuery.data.totalPages,
              })}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!logsQuery.data.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
            >
              {tCommon("next")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
