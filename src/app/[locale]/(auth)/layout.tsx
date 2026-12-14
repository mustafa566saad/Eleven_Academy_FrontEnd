import type { ReactNode } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CalendarCheck2,
  MapPin,
  Users,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { isRtlLocale, type AppLocale } from "@/i18n/routing";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { Reveal } from "@/components/motion/reveal";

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

  const studioHighlights = [
    {
      icon: Users,
      title: t("showcase.point1Title"),
      desc: t("showcase.point1Desc"),
    },
    {
      icon: BookOpenCheck,
      title: t("showcase.point2Title"),
      desc: t("showcase.point2Desc"),
    },
    {
      icon: CalendarCheck2,
      title: t("showcase.point3Title"),
      desc: t("showcase.point3Desc"),
    },
  ];

  return (
    <div className="grid min-h-screen grid-cols-1 bg-eleven-obsidian text-eleven-alabaster lg:grid-cols-12">
      {/* Editorial Brand Panel (Desktop) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-e border-eleven-teal/40 bg-[#0c1216] p-10 lg:col-span-5 lg:flex xl:col-span-6 xl:p-14">
        {/* Subtle Architectural Grid & Restrained Accent */}
        <div
          aria-hidden="true"
          className="cyber-grid-bg pointer-events-none absolute inset-0 opacity-25 [mask-image:radial-gradient(ellipse_80%_70%_at_30%_30%,#000_20%,transparent_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -start-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(0,254,162,0.14)_0%,transparent_70%)] blur-3xl"
        />

        {/* Top Bar: Brand Wordmark + Campus */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-3">
            <BrandLogo
              variant="wordmark-dark"
              className="h-7 w-auto"
              priority
            />
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-eleven-silver">
            <MapPin
              className="h-3.5 w-3.5 text-eleven-mint"
              aria-hidden="true"
            />
            {t("showcase.campus")}
          </span>
        </div>

        {/* Center Editorial Hero */}
        <div className="relative z-10 my-10 max-w-lg text-start">
          <div className="mb-8 inline-flex items-center justify-center rounded-2xl border border-eleven-teal/55 bg-eleven-obsidian/90 p-4">
            <BrandLogo
              variant="hero-mark"
              className="h-24 w-24"
              priority
            />
          </div>

          <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-white xl:text-4xl">
            {t("showcase.headline")}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-eleven-silver">
            {t("showcase.description")}
          </p>
        </div>

        {/* Bottom Studio Highlights */}
        <div className="relative z-10 divide-y divide-eleven-teal/30 border-t border-eleven-teal/35">
          {studioHighlights.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3.5 py-4 text-start first:pt-5 last:pb-0"
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-eleven-teal/60 bg-eleven-obsidian text-eleven-mint">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-eleven-silver">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Form Workspace Panel */}
      <div className="flex min-h-screen flex-col lg:col-span-7 xl:col-span-6">
        <header className="flex items-center justify-between border-b border-eleven-teal/25 px-5 py-4 sm:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-eleven-silver transition hover:text-eleven-mint lg:hidden"
          >
            <BrandLogo
              variant="wordmark-dark"
              className="h-6 w-auto"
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

        <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
          <Reveal y={14} duration={0.4} className="w-full max-w-[440px]">
            {children}
          </Reveal>
        </main>
      </div>
    </div>
  );
}
