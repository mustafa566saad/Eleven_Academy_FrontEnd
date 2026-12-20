import { EnrollmentSteps } from "@/components/public/enrollment-steps";
import { CourseText } from "@/components/public/course-text";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RemoteImage } from "@/components/shared/remote-image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, ArrowRight, CheckCircle2, UserRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { isRtlLocale, type AppLocale } from "@/i18n/routing";
import { buildFileUrl } from "@/lib/api/client";
import { getPublicCourseBySlugOrId } from "@/lib/api/endpoints/public";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const course = await getPublicCourseBySlugOrId(locale as AppLocale, slug);
  if (!course) {
    return { title: "Course Not Found" };
  }
  return {
    title: course.title ?? "Course Details",
    description: course.shortDescription ?? course.description ?? undefined,
  };
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  const [course, t] = await Promise.all([
    getPublicCourseBySlugOrId(appLocale, slug),
    getTranslations("public.coursesPage"),
  ]);

  if (!course) {
    notFound();
  }

  const rtl = isRtlLocale(appLocale);
  const BackIcon = rtl ? ArrowRight : ArrowLeft;
  const thumbnail = buildFileUrl(course.thumbnailUrl);

  const mentors = course.instructors?.filter((inst) => inst.name?.trim()) ?? [];
  const outcomes = (course.whatYouLearn ?? "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-•*\d.)\s]+/, "").trim())
    .filter(Boolean);

  return (
    <div className="bg-eleven-obsidian text-eleven-alabaster">
      {/* Top Hero Band */}
      <div className="border-b border-eleven-teal/50 bg-[#0d1317]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 text-sm font-medium text-eleven-silver transition hover:text-eleven-amber"
          >
            <BackIcon className="h-4 w-4 shrink-0 text-eleven-amber" aria-hidden="true" />
            <span>{t("backToCourses")}</span>
          </Link>

          <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="text-start lg:col-span-7">
              <h1 className="text-3xl font-extrabold leading-tight text-white sm:text-4xl lg:text-5xl">
                <CourseText text={course.title} />
              </h1>

              {(course.shortDescription ||
                (!course.description && !outcomes.length)) && (
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-eleven-silver sm:text-lg">
                  <CourseText
                    text={course.shortDescription || t("detailsFallback")}
                  />
                </p>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href={`/enroll?course=${encodeURIComponent(course.slug || course.id)}`}
                  className="inline-flex h-12 items-center justify-center rounded-xl bg-eleven-mint px-6 text-base font-bold text-eleven-obsidian transition hover:bg-eleven-mint/90"
                >
                  {t("enrollCta")}
                </Link>
                <Link
                  href="/packages"
                  className="inline-flex h-12 items-center justify-center rounded-xl border border-eleven-teal px-6 text-base font-semibold text-eleven-alabaster transition hover:border-eleven-amber hover:text-eleven-amber"
                >
                  {t("pricingCta")}
                </Link>
              </div>
            </div>

            {thumbnail && (
              <div className="lg:col-span-5">
                <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-eleven-teal/70 bg-eleven-obsidian">
                  <RemoteImage
                    src={thumbnail}
                    alt={course.title ?? "Course cover"}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="space-y-10 text-start lg:col-span-8">
            {course.description && (
              <div className="prose-invert max-w-[75ch]">
                <p className="whitespace-pre-line text-base leading-relaxed text-eleven-silver">
                  <CourseText text={course.description} />
                </p>
              </div>
            )}

            {outcomes.length > 0 && (
              <section className="rounded-2xl border border-eleven-teal/60 bg-[#11181d] p-6 sm:p-8">
                <h2 className="text-xl font-bold text-eleven-amber">
                  {t("whatYouLearn")}
                </h2>
                <ul className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {outcomes.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-eleven-alabaster"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-eleven-mint"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Assigned Mentors Sidebar */}
          <aside className="lg:col-span-4">
            {mentors.length > 0 && (
              <div className="rounded-2xl border border-eleven-teal/60 bg-[#11181d] p-6 text-start">
                <h2 className="text-lg font-bold text-white">
                  {t("courseInstructors")}
                </h2>
                <ul className="mt-5 space-y-4">
                  {mentors.map((inst) => {
                    const photo = buildFileUrl(inst.photoUrl);
                    return (
                      <li
                        key={inst.instructorId}
                        className="flex items-center gap-3.5"
                      >
                        {photo ? (
                          <RemoteImage
                            src={photo}
                            alt={inst.name ?? "Instructor"}
                            width={48}
                            height={48}
                            className="h-12 w-12 rounded-full object-cover border border-eleven-teal"
                            fallback={
                              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-eleven-teal bg-eleven-obsidian text-eleven-mint">
                                <UserRound
                                  className="h-5 w-5"
                                  aria-hidden="true"
                                />
                              </div>
                            }
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-eleven-teal bg-eleven-obsidian text-eleven-mint">
                            <UserRound className="h-5 w-5" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <Link
                            href={`/courses?instructorId=${inst.instructorId}`}
                            className="block truncate font-semibold text-white hover:text-eleven-amber"
                          >
                            {inst.name}
                          </Link>
                          {inst.isPrimary && (
                            <span className="mt-0.5 inline-block rounded bg-eleven-amber/15 px-2 py-0.5 text-xs font-medium text-eleven-amber">
                              {t("primaryInstructor")}
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </aside>
        </div>
        <EnrollmentSteps courseId={course.id} />
      </div>
    </div>
  );
}
