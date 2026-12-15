import { CourseText } from "@/components/public/course-text";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { EnrollmentSteps } from "@/components/public/enrollment-steps";
import { getPublicCourseBySlugOrId, getSiteSettings } from "@/lib/api/endpoints/public";
import type { AppLocale } from "@/i18n/routing";

export default async function EnrollmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: AppLocale }>;
  searchParams: Promise<{ course?: string; plan?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { course, plan } = await searchParams;
  const t = await getTranslations("public.enrollment");
  const settings = await getSiteSettings(locale);
  let selection: string;
  let query: string;
  if (typeof course === "string" && course) {
    const item = await getPublicCourseBySlugOrId(locale, course);
    if (!item?.title) notFound();
    selection = item.title;
    query = new URLSearchParams({ course }).toString();
  } else if (plan === "trial" || plan === "single" || plan === "bundle") {
    selection = t(plan);
    query = new URLSearchParams({ plan }).toString();
  } else {
    notFound();
  }

  return (
    <section className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:py-16">
      <p className="font-semibold text-eleven-mint">{t("title")}</p>
      <h1 className="mt-3 wrap-anywhere text-3xl font-bold text-white">
        <CourseText text={selection} />
      </h1>
      <EnrollmentSteps
        selection={selection}
        returnPath={`/enroll?${query}`}
        phone={settings["contact.phone"]?.trim()}
        email={settings["contact.email"]?.trim()}
      />
    </section>
  );
}
