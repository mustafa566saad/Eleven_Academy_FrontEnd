"use client";

import type { ReactNode } from "react";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  FileText,
} from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { isRtlLocale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

export default function InstructorCohortLayout({
  children,
}: {
  children: ReactNode;
}) {
  const params = useParams<{ cohortId: string }>();
  const cohortId = params.cohortId;
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("instructor");
  const rtl = isRtlLocale(locale);
  const BackIcon = rtl ? ArrowRight : ArrowLeft;

  const tabs = [
    {
      href: `/instructor/cohorts/${cohortId}/materials`,
      label: t("tabs.materials"),
      icon: BookOpen,
    },
    {
      href: `/instructor/cohorts/${cohortId}/assignments`,
      label: t("tabs.assignments"),
      icon: FileText,
    },
    {
      href: `/instructor/cohorts/${cohortId}/sessions`,
      label: t("tabs.sessions"),
      icon: CalendarCheck,
    },
    {
      href: `/instructor/cohorts/${cohortId}/evaluations`,
      label: t("tabs.evaluations"),
      icon: ClipboardCheck,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/instructor"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-foreground transition hover:border-eleven-emerald hover:text-eleven-emerald"
            aria-label={t("hubTitle")}
          >
            <BackIcon className="h-4 w-4" aria-hidden="true" />
          </Link>
          <div className="text-start">
            <p className="text-xs font-medium text-muted-foreground">
              {t("hubTitle")}
            </p>
            <p className="font-mono text-sm font-bold text-foreground" dir="ltr">
              {cohortId}
            </p>
          </div>
        </div>

        <nav
          aria-label="Cohort Workspace"
          className="flex flex-wrap items-center gap-1.5"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "relative inline-flex h-10 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors",
                  active
                    ? "text-eleven-emerald"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="instructor-cohort-tab"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 -z-10 rounded-lg border border-eleven-emerald/40 bg-eleven-emerald/10"
                  />
                )}
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {children}
    </div>
  );
}
