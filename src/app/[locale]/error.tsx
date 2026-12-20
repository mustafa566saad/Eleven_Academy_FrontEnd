"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("common");

  useEffect(() => {
    console.error("Unhandled route error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-eleven-obsidian px-4 text-eleven-alabaster">
      <div
        role="alert"
        className="w-full max-w-md rounded-2xl border border-eleven-teal/70 bg-[#11181d] p-8 text-center shadow-2xl"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/15 text-destructive">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-white">{t("error")}</h1>
        {error.message && (
          <p className="mt-2 text-sm text-eleven-silver">{error.message}</p>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button type="button" variant="mint" onClick={reset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t("retry")}</span>
          </Button>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-eleven-teal px-4 text-sm font-semibold text-eleven-alabaster hover:border-eleven-amber hover:text-eleven-amber"
          >
            {t("backHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}
