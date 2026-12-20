import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { BrandLogo } from "@/components/shared/brand-logo";

export default async function LocaleNotFound() {
  const t = await getTranslations("common");
  const tNav = await getTranslations("nav");

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-eleven-obsidian px-4 text-center text-eleven-alabaster">
      <BrandLogo variant="mark-color" className="h-16 w-16" />
      <p className="mt-6 font-mono text-sm font-bold text-eleven-amber">404</p>
      <h1 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
        {t("noResults")}
      </h1>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-xl bg-eleven-mint px-5 text-sm font-bold text-eleven-obsidian hover:bg-eleven-mint/90"
        >
          {t("backHome")}
        </Link>
        <Link
          href="/courses"
          className="inline-flex h-11 items-center rounded-xl border border-eleven-teal px-5 text-sm font-semibold text-eleven-alabaster hover:border-eleven-amber hover:text-eleven-amber"
        >
          {tNav("courses")}
        </Link>
      </div>
    </div>
  );
}
