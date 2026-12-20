import { Packages } from "@/components/public/enrollment-steps";
import type { Metadata } from "next";
import { AccentText } from "@/components/shared/accent-text";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { type AppLocale } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "public.packagesPage",
  });
  return {
    title: t("title"),
    description: t("subtitle"),
  };
}

export default async function PackagesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  const t = await getTranslations("public.packagesPage");
  const a = await getTranslations("admissions");
  return (
    <section className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-8">
      <h1 className="text-3xl font-bold"><AccentText text={t("title")} phrase={t("titleAccent")} /></h1>
      <p>{a("bundleHint")}</p>
      <Packages />
      <Link
        className="inline-block py-3 font-bold text-eleven-mint"
        href="/courses"
      >
        {a("discover")}
      </Link>
      <h2 className="text-xl font-bold">{t("enrollmentStepsHeading")}</h2>
      <ol className="grid gap-4 sm:grid-cols-3">
        {["chooseGroup", "selectHint", "step0"].map((k, i) => (
          <li key={k} className="rounded-xl bg-card p-5">
            <span className="font-bold text-eleven-amber">{i + 1} · </span>
            {a(k)}
          </li>
        ))}
      </ol>
    </section>
  );
}
