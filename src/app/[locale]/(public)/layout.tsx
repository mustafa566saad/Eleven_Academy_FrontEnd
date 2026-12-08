import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";

export default async function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  const tNav = await getTranslations("nav");
  const tBrand = await getTranslations("brand");

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-eleven-teal/60 bg-eleven-obsidian/95 text-eleven-alabaster backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <BrandLogo variant="lockup-dark" className="h-10 w-auto" priority />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-eleven-silver">
            <Link
              href="/"
              className="transition-colors hover:text-eleven-mint"
            >
              {tNav("home")}
            </Link>
            <Link
              href="/courses"
              className="transition-colors hover:text-eleven-mint"
            >
              {tNav("courses")}
            </Link>
            <Link
              href="/packages"
              className="transition-colors hover:text-eleven-mint"
            >
              {tNav("packages")}
            </Link>
            <Link
              href="/instructors"
              className="transition-colors hover:text-eleven-mint"
            >
              {tNav("instructors")}
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <LocaleSwitcher />
            <Link
              href="/login"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-eleven-mint px-4 text-sm font-semibold text-eleven-obsidian transition hover:bg-eleven-mint/90"
            >
              {tNav("login")}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-eleven-teal/50 bg-eleven-obsidian text-eleven-silver">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <BrandLogo variant="mark-color" className="h-8 w-8" />
            <div>
              <p className="font-semibold text-eleven-alabaster">
                {tBrand("name")}
              </p>
              <p className="text-xs text-eleven-silver/80">
                {tBrand("campus")} — {tBrand("slogan")}
              </p>
            </div>
          </div>
          <p className="text-xs text-eleven-silver/70">
            © {new Date().getFullYear()} Eleven Academy. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
