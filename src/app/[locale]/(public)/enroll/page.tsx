import { AccentText } from "@/components/shared/accent-text";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  CourseBooking,
  Packages,
} from "@/components/public/enrollment-steps";
import {
  getSiteSettings,
} from "@/lib/api/endpoints/public";
import type { AppLocale } from "@/i18n/routing";

export default async function EnrollmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: AppLocale }>;
  searchParams: Promise<{
    course?: string;
    plan?: string;
    packageId?: string;
    groups?: string;
    planId?: string;
  }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { course, packageId, groups, planId, plan } = await searchParams;
  const t = await getTranslations("admissions");
  const settings = await getSiteSettings(locale);
  const phone = settings["contact.phone"]?.trim(),
    email = settings["contact.email"]?.trim();
  const selection = {
    groups: typeof groups === "string" ? groups : "",
    plan: typeof planId === "string" ? planId : "",
  };
  return (
    <section className="mx-auto max-w-4xl space-y-6 px-4 py-12">
      <h1 className="text-3xl font-bold">
        <AccentText text={t("submit")} phrase={t("submitAccent")} />
      </h1>
      {typeof course === "string" && course ? (
        <CourseBooking course={course} {...selection} />
      ) : packageId || plan === "bundle" ? (
        <Packages id={packageId} {...selection} />
      ) : null}
      <Link className="block py-3 font-bold text-eleven-mint" href="/courses">
        {t("discover")}
      </Link>
      <div className="flex flex-wrap gap-4">
        {phone && (
          <a dir="ltr" href={"tel:" + phone}>
            {phone}
          </a>
        )}
        {email && <a href={"mailto:" + email}>{email}</a>}
      </div>
    </section>
  );
}
