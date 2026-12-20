"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { queryKeys } from "@/lib/api/query-keys";
import { getMyPayments } from "@/lib/api/endpoints/student";
import { formatEGP } from "@/lib/format/currency";
import { formatCairoDateTime } from "@/lib/format/datetime";
import { PaymentStatus } from "@/types/enums";
import { Button } from "@/components/ui/button";

export default function StudentPaymentsPage() {
  const t = useTranslations("student");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const [page, setPage] = useState(1);

  const paymentsQuery = useQuery({
    queryKey: queryKeys.student.payments(page),
    queryFn: () => getMyPayments(page, 15),
  });

  return (
    <div className="space-y-5 text-start">
      <h1 className="text-2xl font-bold text-foreground">
        {t("paymentsTitle")}
      </h1>

      {paymentsQuery.isLoading ? (
        <div className="h-44 animate-pulse rounded-xl border border-border bg-card" />
      ) : paymentsQuery.data?.items.length ? (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-start">{t("paymentDate")}</th>
                <th className="px-4 py-3 text-start">{t("amount")}</th>
                <th className="px-4 py-3 text-start">{t("paymentMethod")}</th>
                <th className="px-4 py-3 text-end">{t("status")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paymentsQuery.data.items.map((p) => {
                const refunded = p.status === PaymentStatus.Refunded;
                return (
                  <tr key={p.id} className="hover:bg-muted/20">
                    <td className="px-4 py-3 text-xs tabular-nums">
                      {formatCairoDateTime(p.receivedAt, locale)}
                    </td>
                    <td className="px-4 py-3 font-bold tabular-nums text-eleven-amber">
                      {formatEGP(p.amount, locale)}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {t(`paymentMethods.${p.method}`)}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${
                          refunded
                            ? "bg-destructive/15 text-destructive"
                            : "bg-eleven-emerald/15 text-eleven-emerald"
                        }`}
                      >
                        {t(`paymentStatuses.${p.status}`)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {paymentsQuery.data.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!paymentsQuery.data.hasPreviousPage}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                {tCommon("previous")}
              </Button>
              <span className="text-muted-foreground tabular-nums">
                {tCommon("pageOf", {
                  page: paymentsQuery.data.page,
                  total: paymentsQuery.data.totalPages,
                })}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!paymentsQuery.data.hasNextPage}
                onClick={() => setPage((p) => p + 1)}
              >
                {tCommon("next")}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          {t("noPayments")}
        </div>
      )}
    </div>
  );
}
