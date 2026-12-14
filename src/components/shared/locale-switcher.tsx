"use client";

import { useLocale, useTranslations } from "next-intl";
import { Globe } from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

interface LocaleSwitcherProps {
  className?: string;
}

export function LocaleSwitcher({ className }: LocaleSwitcherProps) {
  const locale = useLocale();
  const t = useTranslations("nav");
  const pathname = usePathname();
  const router = useRouter();

  const nextLocale = locale === "ar" ? "en" : "ar";

  function handleSwitch() {
    const qs = typeof window !== "undefined" ? window.location.search : "";
    router.replace(qs ? `${pathname}${qs}` : pathname, { locale: nextLocale });
  }

  return (
    <button
      type="button"
      onClick={handleSwitch}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border border-eleven-teal/70 px-3 py-1.5 text-sm font-medium text-eleven-alabaster transition hover:border-eleven-mint hover:text-eleven-mint cursor-pointer",
        className
      )}
      aria-label={t("switchLanguage")}
    >
      <Globe className="h-4 w-4 shrink-0" />
      <span>{t("switchLanguage")}</span>
    </button>
  );
}
