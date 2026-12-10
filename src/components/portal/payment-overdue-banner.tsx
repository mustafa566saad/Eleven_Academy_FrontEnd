"use client";

import { useTranslations } from "next-intl";
import { Lock } from "lucide-react";
import { Link } from "@/i18n/navigation";

interface PaymentOverdueBannerProps {
  detail?: string | null;
}

export function PaymentOverdueBanner({ detail }: PaymentOverdueBannerProps) {
  const t = useTranslations("portal.student");

  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-xl border border-eleven-gold/50 bg-eleven-gold/10 p-5 text-start sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <Lock
          className="mt-0.5 h-5 w-5 shrink-0 text-eleven-gold"
          aria-hidden="true"
        />
        <div>
          <h2 className="text-sm font-bold text-foreground">
            {t("paymentOverdueTitle")}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {detail || t("paymentOverdueBody")}
          </p>
        </div>
      </div>

      <Link
        href="/student/enrollments"
        className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-eleven-obsidian px-4 text-xs font-bold text-eleven-mint transition hover:bg-eleven-obsidian/90"
      >
        {t("enrollments")}
      </Link>
    </div>
  );
}
