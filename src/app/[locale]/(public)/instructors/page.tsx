import type { Metadata } from "next";
import { AccentText } from "@/components/shared/accent-text";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RemoteImage } from "@/components/shared/remote-image";
import { ArrowLeft, ArrowRight, UserRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { isRtlLocale, type AppLocale } from "@/i18n/routing";
import { buildFileUrl } from "@/lib/api/client";
import { getPublicInstructors } from "@/lib/api/endpoints/public";
import { Reveal, StaggerGrid, StaggerItem } from "@/components/motion/reveal";
import { SpotlightCard } from "@/components/motion/spotlight-card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "public.instructorsPage",
  });
  return {
    title: t("title"),
    description: t("subtitle"),
  };
}

export default async function InstructorsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { locale } = await params;
  const { page } = await searchParams;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  const currentPage = Math.max(1, Number(page) || 1);

  const [t, tCommon, instructorsPage] = await Promise.all([
    getTranslations("public.instructorsPage"),
    getTranslations("common"),
    getPublicInstructors(appLocale, currentPage, 12),
  ]);

  const namedInstructors = instructorsPage.items.filter((inst) => inst.name?.trim());
  const rtl = isRtlLocale(appLocale);
  const ArrowIcon = rtl ? ArrowLeft : ArrowRight;

  return (
    <div className="min-h-[70vh] bg-eleven-obsidian text-eleven-alabaster">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <Reveal className="max-w-3xl text-start">
          <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
            <AccentText text={t("title")} phrase={t("titleAccent")} />
          </h1>
          <p className="mt-3 text-base text-eleven-silver">{t("subtitle")}</p>
        </Reveal>

        {namedInstructors.length > 0 ? (
          <StaggerGrid className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {namedInstructors.map((inst) => {
              const photo = buildFileUrl(inst.photoUrl);
              return (
                <StaggerItem key={inst.id} className="h-full">
                  <SpotlightCard className="h-full rounded-xl border border-eleven-teal/70 bg-[#11181d] p-6 text-start hover:border-eleven-mint/60">
                    <div className="flex items-center gap-4">
                      {photo ? (
                        <RemoteImage
                          src={photo}
                          alt={inst.name ?? "Eleven Academy Mentor"}
                          width={64}
                          height={64}
                          className="h-16 w-16 shrink-0 rounded-full border border-eleven-teal object-cover"
                          fallback={
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-eleven-teal bg-eleven-obsidian text-eleven-mint">
                              <UserRound className="h-7 w-7" aria-hidden="true" />
                            </div>
                          }
                        />
                      ) : (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-eleven-teal bg-eleven-obsidian text-eleven-mint">
                          <UserRound className="h-7 w-7" aria-hidden="true" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h2 className="truncate text-lg font-bold text-white">
                          {inst.name}
                        </h2>
                        {inst.specialization && (
                          <p className="mt-0.5 text-sm font-medium text-eleven-amber">
                            {inst.specialization}
                          </p>
                        )}
                      </div>
                    </div>

                    {inst.bio && (
                      <p className="mt-4 flex-1 text-sm leading-relaxed text-eleven-silver">
                        {inst.bio}
                      </p>
                    )}

                    <div className="mt-5 border-t border-eleven-teal/40 pt-4">
                      <Link
                        href={`/courses?instructorId=${inst.id}`}
                        className="group inline-flex items-center gap-2 text-sm font-semibold text-eleven-mint hover:text-white"
                      >
                        <span>{t("viewCourses")}</span>
                        <ArrowIcon
                          className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1 rtl:group-hover:-translate-x-1"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  </SpotlightCard>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        ) : (
          <div className="mt-12 rounded-2xl border border-eleven-teal/60 bg-[#11181d] p-10 text-center">
            <h2 className="text-lg font-bold text-white">{t("emptyTitle")}</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-eleven-silver">
              {t("emptyDesc")}
            </p>
          </div>
        )}
        {instructorsPage.totalPages > 1 && (
          <nav
            aria-label="Pagination"
            className="mt-12 flex items-center justify-center gap-3"
          >
            {instructorsPage.hasPreviousPage ? (
              <Link
                href={
                  currentPage - 1 > 1
                    ? `/instructors?page=${currentPage - 1}`
                    : "/instructors"
                }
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
                page: instructorsPage.page,
                total: instructorsPage.totalPages,
              })}
            </span>
            {instructorsPage.hasNextPage ? (
              <Link
                href={`/instructors?page=${currentPage + 1}`}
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
      </div>
    </div>
  );
}
