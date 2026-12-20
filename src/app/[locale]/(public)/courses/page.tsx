import type { Metadata } from "next";
import { AccentText } from "@/components/shared/accent-text";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Search, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { CourseCard } from "@/components/public/course-card";
import { Reveal, StaggerGrid, StaggerItem } from "@/components/motion/reveal";
import {
  getPublicCourses,
  getInstructorOptions,
} from "@/lib/api/endpoints/public";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "public.coursesPage" });
  return {
    title: t("title"),
    description: t("subtitle"),
  };
}

export default async function CoursesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; instructorId?: string; page?: string }>;
}) {
  const { locale } = await params;
  const { q, instructorId, page } = await searchParams;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  const currentPage = Math.max(1, Number(page) || 1);

  const [t, tCommon, coursesPage, instructors] = await Promise.all([
    getTranslations("public.coursesPage"),
    getTranslations("common"),
    getPublicCourses(appLocale, {
      q: q?.trim() || undefined,
      instructorId: instructorId || undefined,
      page: currentPage,
      pageSize: 12,
    }),
    getInstructorOptions(appLocale),
  ]);

  const hasFilters = Boolean(q?.trim() || instructorId);

  function buildPageHref(targetPage: number): string {
    const sp = new URLSearchParams();
    if (q?.trim()) sp.set("q", q.trim());
    if (instructorId) sp.set("instructorId", instructorId);
    if (targetPage > 1) sp.set("page", String(targetPage));
    const qs = sp.toString();
    return qs ? `/courses?${qs}` : "/courses";
  }

  return (
    <div className="min-h-[70vh] bg-eleven-obsidian text-eleven-alabaster">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <Reveal className="max-w-3xl text-start">
          <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
            <AccentText text={t("title")} phrase={t("titleAccent")} />
          </h1>
          <p className="mt-3 text-base text-eleven-silver">{t("subtitle")}</p>
        </Reveal>

        {/* Filter & Search Bar (URL-synced SSR form) */}
        <form
          key={JSON.stringify([q, instructorId])}
          method="get"
          className="mt-8 flex flex-col gap-3 rounded-xl border border-eleven-teal/60 bg-[#11181d] p-4 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-eleven-silver"
              aria-hidden="true"
            />
            <label htmlFor="course-search" className="sr-only">
              {t("searchPlaceholder")}
            </label>
            <input
              id="course-search"
              name="q"
              type="search"
              defaultValue={q ?? ""}
              placeholder={t("searchPlaceholder")}
              className="h-11 w-full rounded-lg border border-eleven-teal bg-eleven-obsidian ps-10 pe-3.5 text-sm text-white placeholder:text-eleven-silver/60 focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
            />
          </div>

          {(instructors.size > 0 || instructorId) && (
            <div className="sm:w-56">
              <label htmlFor="instructor-filter" className="sr-only">
                {t("allInstructors")}
              </label>
              <select
                id="instructor-filter"
                name="instructorId"
                defaultValue={instructorId ?? ""}
                className="h-11 w-full rounded-lg border border-eleven-teal bg-eleven-obsidian px-3 text-sm text-white focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
              >
                <option value="">{t("allInstructors")}</option>
                {instructorId && !instructors.has(instructorId) && (
                  <option value={instructorId}>{t("selectedInstructor")}</option>
                )}
                {Array.from(instructors, ([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center rounded-lg bg-eleven-mint px-5 text-sm font-bold text-eleven-obsidian transition hover:bg-eleven-mint/90 cursor-pointer"
            >
              {t("filterButton")}
            </button>
            {hasFilters && (
              <Link
                href="/courses"
                className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-eleven-teal px-3 text-sm font-medium text-eleven-silver hover:border-eleven-mint hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>{tCommon("clearFilter")}</span>
              </Link>
            )}
          </div>
        </form>

        {/* Results Grid */}
        {coursesPage.items.length > 0 ? (
          <>
            <StaggerGrid className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {coursesPage.items.map((course) => (
                <StaggerItem key={course.id} className="h-full">
                  <CourseCard
                    course={course}
                    locale={appLocale}
                    ctaLabel={tCommon("learnMore")}
                  />
                </StaggerItem>
              ))}
            </StaggerGrid>

            {coursesPage.totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className="mt-12 flex items-center justify-center gap-3"
              >
                {coursesPage.hasPreviousPage ? (
                  <Link
                    href={buildPageHref(currentPage - 1)}
                    className="inline-flex h-11 items-center rounded-lg border border-eleven-teal px-4 text-sm font-semibold text-eleven-alabaster hover:border-eleven-amber hover:text-eleven-amber"
                  >
                    {tCommon("previous")}
                  </Link>
                ) : (
                  <span className="inline-flex h-11 items-center rounded-lg border border-eleven-teal/30 px-4 text-sm text-eleven-silver/40">
                    {tCommon("previous")}
                  </span>
                )}

                <span className="text-sm text-eleven-silver tabular-nums">
                  {tCommon("pageOf", {
                    page: coursesPage.page,
                    total: coursesPage.totalPages,
                  })}
                </span>

                {coursesPage.hasNextPage ? (
                  <Link
                    href={buildPageHref(currentPage + 1)}
                    className="inline-flex h-11 items-center rounded-lg border border-eleven-teal px-4 text-sm font-semibold text-eleven-alabaster hover:border-eleven-amber hover:text-eleven-amber"
                  >
                    {tCommon("next")}
                  </Link>
                ) : (
                  <span className="inline-flex h-11 items-center rounded-lg border border-eleven-teal/30 px-4 text-sm text-eleven-silver/40">
                    {tCommon("next")}
                  </span>
                )}
              </nav>
            )}
          </>
        ) : (
          <div className="mt-12 rounded-2xl border border-eleven-teal/60 bg-[#11181d] p-10 text-center">
            <h2 className="text-lg font-bold text-white">{t("emptyTitle")}</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-eleven-silver">
              {t("emptyDesc")}
            </p>
            {hasFilters && (
              <div className="mt-6">
                <Link
                  href="/courses"
                  className="inline-flex h-11 items-center rounded-lg bg-eleven-mint px-5 text-sm font-bold text-eleven-obsidian"
                >
                  {tCommon("clearFilter")}
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
