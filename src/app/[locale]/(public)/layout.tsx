import { PortalLink } from "@/components/public/portal-link";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { BrandLogo } from "@/components/shared/brand-logo";
import { PublicHeader } from "@/components/public/public-header";
import { SocialLinks } from "@/components/public/social-links";
import { ScrollProgressBar } from "@/components/motion/scroll-progress-bar";

export default async function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  const tNav = await getTranslations("nav");
  const tBrand = await getTranslations("brand");

  return (
    <div className="flex min-h-screen flex-col">
      <ScrollProgressBar />
      <PublicHeader />

      <main className="flex-1">{children}</main>

      <footer className="border-t border-eleven-teal/50 bg-eleven-obsidian text-eleven-silver">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="flex items-center gap-3.5">
              <BrandLogo variant="mark-color" className="h-10 w-10" />
              <div className="text-start">
                <p className="font-bold text-white">{tBrand("name")}</p>
                <p className="text-xs text-eleven-silver/80">
                  {tBrand("campus")} — {tBrand("slogan")}
                </p>
              </div>
            </div>

            <nav
              aria-label="Footer"
              className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm"
            >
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
              <PortalLink className="transition-colors hover:text-eleven-mint" />
            </nav>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-5 border-t border-eleven-teal/40 pt-6 text-xs text-eleven-silver/70">
            <div id="contact" tabIndex={-1} className="scroll-mt-20 rounded-xl p-2 target:ring-1 target:ring-eleven-mint/60">
              <h2 className="mb-2 text-sm font-semibold text-eleven-mint">{tNav("contactUs")}</h2>
              <SocialLinks />
            </div>
            <span>© {new Date().getFullYear()} Eleven Academy. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
