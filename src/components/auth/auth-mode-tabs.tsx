"use client";

import { m } from "framer-motion";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

interface AuthModeTabsProps {
  active: "login" | "register";
}

export function AuthModeTabs({ active }: AuthModeTabsProps) {
  const t = useTranslations("auth");

  return (
    <div
      role="tablist"
      aria-label={active === "login" ? t("loginTitle") : t("registerTitle")}
      className="mb-7 grid grid-cols-2 rounded-xl border border-eleven-teal/55 bg-eleven-obsidian/80 p-1"
    >
      {active === "login" ? (
        <span
          role="tab"
          aria-selected="true"
          className="relative rounded-lg px-3 py-2.5 text-center text-sm font-bold text-eleven-obsidian"
        >
          <m.span
            layoutId="auth-mode-active-pill"
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="absolute inset-0 rounded-lg bg-eleven-mint shadow-[0_4px_18px_rgba(0,254,162,0.28)]"
          />
          <span className="relative z-10">{t("tabLogin")}</span>
        </span>
      ) : (
        <Link
          href="/login"
          role="tab"
          aria-selected="false"
          className="rounded-lg px-3 py-2.5 text-center text-sm font-medium text-eleven-silver transition hover:text-white"
        >
          {t("tabLogin")}
        </Link>
      )}

      {active === "register" ? (
        <span
          role="tab"
          aria-selected="true"
          className="relative rounded-lg px-3 py-2.5 text-center text-sm font-bold text-eleven-obsidian"
        >
          <m.span
            layoutId="auth-mode-active-pill"
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="absolute inset-0 rounded-lg bg-eleven-mint shadow-[0_4px_18px_rgba(0,254,162,0.28)]"
          />
          <span className="relative z-10">{t("tabRegister")}</span>
        </span>
      ) : (
        <Link
          href="/register"
          role="tab"
          aria-selected="false"
          className="rounded-lg px-3 py-2.5 text-center text-sm font-medium text-eleven-silver transition hover:text-white"
        >
          {t("tabRegister")}
        </Link>
      )}
    </div>
  );
}
