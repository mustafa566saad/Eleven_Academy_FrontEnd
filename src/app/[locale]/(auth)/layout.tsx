import type { ReactNode } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { isRtlLocale, type AppLocale } from "@/i18n/routing";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { Reveal } from "@/components/motion/reveal";
import {
  AuthShowcase,
  type AuthShowcaseTrack,
} from "@/components/auth/auth-showcase";

export default async function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [locale, t] = await Promise.all([
    getLocale(),
    getTranslations("auth"),
  ]);
  const rtl = isRtlLocale(locale as AppLocale);
  const BackArrow = rtl ? ArrowRight : ArrowLeft;

  const tracks: AuthShowcaseTrack[] = [
    {
      id: "code",
      label: t("showcase.tracks.code.label"),
      title: t("showcase.tracks.code.title"),
      summary: t("showcase.tracks.code.summary"),
      meta: t("showcase.tracks.code.meta"),
    },
    {
      id: "robotics",
      label: t("showcase.tracks.robotics.label"),
      title: t("showcase.tracks.robotics.title"),
      summary: t("showcase.tracks.robotics.summary"),
      meta: t("showcase.tracks.robotics.meta"),
    },
    {
      id: "design",
      label: t("showcase.tracks.design.label"),
      title: t("showcase.tracks.design.title"),
      summary: t("showcase.tracks.design.summary"),
      meta: t("showcase.tracks.design.meta"),
    },
    {
      id: "founders",
      label: t("showcase.tracks.founders.label"),
      title: t("showcase.tracks.founders.title"),
      summary: t("showcase.tracks.founders.summary"),
      meta: t("showcase.tracks.founders.meta"),
    },
  ];

  const stats = [
    { value: t("showcase.stat1Value"), label: t("showcase.stat1Label") },
    { value: t("showcase.stat2Value"), label: t("showcase.stat2Label") },
    { value: t("showcase.stat3Value"), label: t("showcase.stat3Label") },
  ];

  return (
    <div className="grid min-h-screen grid-cols-1 bg-eleven-obsidian text-eleven-alabaster lg:grid-cols-12">
      {/* Interactive Animated Brand Showcase (Desktop) */}
      <AuthShowcase
        campus={t("showcase.campus")}
        headline={t("showcase.headline")}
        description={t("showcase.description")}
        studioLabel={t("showcase.studioLabel")}
        stats={stats}
        tracks={tracks}
      />

      {/* Sculpted Form Workspace Panel */}
      <div className="relative flex min-h-screen flex-col overflow-hidden bg-eleven-obsidian lg:col-span-6">
        {/* Subtle Ambient Depth Behind Form Card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 end-0 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(0,254,162,0.08)_0%,transparent_70%)] blur-3xl"
        />

        <header className="relative z-10 flex items-center justify-between border-b border-eleven-teal/30 px-5 py-4 sm:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 lg:hidden"
          >
            <BrandLogo variant="mark-color" className="h-8 w-8" priority />
            <BrandLogo
              variant="wordmark-dark"
              className="h-5 w-auto"
              priority
            />
          </Link>

          <Link
            href="/"
            className="hidden items-center gap-2 text-sm font-medium text-eleven-silver transition hover:text-eleven-mint lg:inline-flex"
          >
            <BackArrow className="h-4 w-4" aria-hidden="true" />
            <span>{t("backToHome")}</span>
          </Link>

          <LocaleSwitcher />
        </header>

        <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-8 lg:px-10">
          <Reveal y={18} duration={0.45} className="w-full max-w-[460px]">
            <div className="relative overflow-hidden rounded-3xl border border-eleven-teal/55 bg-[#0e151a]/92 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-md sm:p-8">
              {/* Precision Top Hairline Accent */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-eleven-mint/65 to-transparent"
              />
              {children}
            </div>
          </Reveal>
        </main>
      </div>
    </div>
  );
}
