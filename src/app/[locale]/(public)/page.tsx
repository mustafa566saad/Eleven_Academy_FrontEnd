import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowLeft,
  ArrowRight,
  Code2,
  Cpu,
  Layers,
  Rocket,
  Users,
  Wallet,
  Award,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { isRtlLocale, type AppLocale } from "@/i18n/routing";
import { BrandLogo } from "@/components/shared/brand-logo";
import { CourseCard } from "@/components/public/course-card";
import { CampusGallery } from "@/components/public/campus-gallery";
import { TestimonialsCarousel } from "@/components/public/testimonials-carousel";
import { FaqAccordion } from "@/components/public/faq-accordion";
import {
  getFaqItems,
  getGallery,
  getPublicCourses,
  getSiteSettings,
  getTestimonials,
} from "@/lib/api/endpoints/public";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  const [tHero, tTracks, tCourses, tGallery, tTestimonials, tFaq, tCta, tCommon] =
    await Promise.all([
      getTranslations("public.hero"),
      getTranslations("public.tracks"),
      getTranslations("public.featuredCourses"),
      getTranslations("public.gallery"),
      getTranslations("public.testimonials"),
      getTranslations("public.faq"),
      getTranslations("public.cta"),
      getTranslations("common"),
    ]);

  const [settings, coursesPage, gallery, testimonials, faqItems] =
    await Promise.all([
      getSiteSettings(appLocale),
      getPublicCourses(appLocale, { page: 1, pageSize: 6 }),
      getGallery(),
      getTestimonials(appLocale),
      getFaqItems(appLocale),
    ]);

  const rtl = isRtlLocale(appLocale);
  const ArrowIcon = rtl ? ArrowLeft : ArrowRight;

  const heroTitle = settings["hero.title"] || tHero("title");
  const heroSubtitle = settings["hero.subtitle"] || tHero("subtitle");

  const faculties = [
    {
      title: tTracks("codeTitle"),
      desc: tTracks("codeDesc"),
      tiers: tTracks("codeTiers"),
      icon: Code2,
      accentBorder: "border-t-eleven-mint",
      iconColor: "text-eleven-mint",
    },
    {
      title: tTracks("roboticsTitle"),
      desc: tTracks("roboticsDesc"),
      tiers: tTracks("roboticsTiers"),
      icon: Cpu,
      accentBorder: "border-t-track-ai",
      iconColor: "text-track-ai",
    },
    {
      title: tTracks("designTitle"),
      desc: tTracks("designDesc"),
      tiers: tTracks("designTiers"),
      icon: Layers,
      accentBorder: "border-t-track-design",
      iconColor: "text-track-design",
    },
    {
      title: tTracks("foundersTitle"),
      desc: tTracks("foundersDesc"),
      tiers: tTracks("foundersTiers"),
      icon: Rocket,
      accentBorder: "border-t-eleven-gold",
      iconColor: "text-eleven-gold",
    },
  ];

  return (
    <div>
      {/* 1. Flagship Obsidian Hero */}
      <section className="relative overflow-hidden bg-eleven-obsidian text-eleven-alabaster">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_center,rgba(0,254,162,0.14),transparent_55%)]" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
            <div className="mb-6">
              <BrandLogo
                variant="mark-color"
                className="mx-auto h-20 w-20 sm:h-24 sm:w-24"
                priority
              />
            </div>

            <p className="inline-flex items-center rounded-full border border-eleven-teal bg-eleven-teal/25 px-4 py-1.5 text-xs font-medium text-eleven-mint">
              {tHero("badge")}
            </p>

            <h1 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              {heroTitle}
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-eleven-silver sm:text-lg">
              {heroSubtitle}
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/courses"
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-eleven-mint px-6 text-base font-bold text-eleven-obsidian transition hover:bg-eleven-mint/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-mint focus-visible:ring-offset-2 focus-visible:ring-offset-eleven-obsidian"
              >
                <span>{tHero("primaryCta")}</span>
                <ArrowIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center rounded-xl border border-eleven-teal bg-eleven-teal/20 px-6 text-base font-semibold text-eleven-alabaster transition hover:border-eleven-mint hover:text-eleven-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-mint"
              >
                {tHero("secondaryCta")}
              </Link>
            </div>
          </div>

          {/* Grounded Studio Metrics Strip */}
          <div className="mt-14 grid grid-cols-1 gap-3 border-t border-eleven-teal/50 pt-8 sm:grid-cols-3">
            <div className="flex items-center gap-3 text-start">
              <Users
                className="h-5 w-5 shrink-0 text-eleven-mint"
                aria-hidden="true"
              />
              <span className="text-sm font-medium text-eleven-alabaster">
                {tHero("statCohort")}
              </span>
            </div>
            <div className="flex items-center gap-3 text-start">
              <Award
                className="h-5 w-5 shrink-0 text-eleven-mint"
                aria-hidden="true"
              />
              <span className="text-sm font-medium text-eleven-alabaster">
                {tHero("statRatio")}
              </span>
            </div>
            <div className="flex items-center gap-3 text-start">
              <Wallet
                className="h-5 w-5 shrink-0 text-eleven-mint"
                aria-hidden="true"
              />
              <span className="text-sm font-medium text-eleven-alabaster">
                {tHero("statModel")}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Four Modular Faculties */}
      <section className="border-t border-eleven-teal/40 bg-[#0d1317] py-16 text-eleven-alabaster lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl text-start">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">
              {tTracks("heading")}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-eleven-silver">
              {tTracks("subheading")}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {faculties.map((track) => {
              const Icon = track.icon;
              return (
                <div
                  key={track.title}
                  className={`flex flex-col rounded-xl border border-eleven-teal/60 border-t-2 ${track.accentBorder} bg-eleven-obsidian p-6 text-start`}
                >
                  <Icon
                    className={`h-6 w-6 ${track.iconColor}`}
                    aria-hidden="true"
                  />
                  <h3 className="mt-4 text-lg font-bold text-white">
                    {track.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-eleven-silver">
                    {track.desc}
                  </p>
                  <p className="mt-4 border-t border-eleven-teal/40 pt-3 text-xs font-medium text-eleven-alabaster/80">
                    {track.tiers}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Live Published Courses */}
      <section className="border-t border-eleven-teal/40 bg-eleven-obsidian py-16 text-eleven-alabaster lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl text-start">
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                {tCourses("heading")}
              </h2>
              <p className="mt-2 text-base text-eleven-silver">
                {tCourses("subheading")}
              </p>
            </div>
            <Link
              href="/courses"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-eleven-teal px-4 text-sm font-semibold text-eleven-mint transition hover:border-eleven-mint"
            >
              <span>{tCourses("viewCatalog")}</span>
              <ArrowIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          {coursesPage.items.length > 0 ? (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {coursesPage.items.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  locale={appLocale}
                  ctaLabel={tCommon("learnMore")}
                />
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-xl border border-eleven-teal/60 bg-[#11181d] p-8 text-center">
              <h3 className="text-lg font-bold text-white">
                {tCourses("emptyTitle")}
              </h3>
              <p className="mx-auto mt-2 max-w-lg text-sm text-eleven-silver">
                {tCourses("emptyDesc")}
              </p>
              <div className="mt-6">
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center rounded-lg bg-eleven-mint px-5 text-sm font-bold text-eleven-obsidian"
                >
                  {tCta("primary")}
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. Campus Gallery (when published) */}
      {gallery.length > 0 && (
        <section className="border-t border-eleven-teal/40 bg-[#0d1317] py-16 text-eleven-alabaster lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 max-w-2xl text-start">
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                {tGallery("heading")}
              </h2>
              <p className="mt-2 text-base text-eleven-silver">
                {tGallery("subheading")}
              </p>
            </div>
            <CampusGallery items={gallery} />
          </div>
        </section>
      )}

      {/* 5. Verified Testimonials (Light Alabaster surface for visual rhythm) */}
      {testimonials.length > 0 && (
        <section className="border-t border-border bg-eleven-alabaster py-16 text-foreground lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
                {tTestimonials("heading")}
              </h2>
              <p className="mt-2 text-base text-muted-foreground">
                {tTestimonials("subheading")}
              </p>
            </div>
            <TestimonialsCarousel items={testimonials} />
          </div>
        </section>
      )}

      {/* 6. FAQ Accordion (when published) */}
      {faqItems.length > 0 && (
        <section className="border-t border-border bg-background py-16 text-foreground lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
                {tFaq("heading")}
              </h2>
              <p className="mt-2 text-base text-muted-foreground">
                {tFaq("subheading")}
              </p>
            </div>
            <FaqAccordion items={faqItems} />
          </div>
        </section>
      )}

      {/* 7. Final Conversion CTA */}
      <section className="border-t border-eleven-teal/60 bg-eleven-obsidian py-16 text-eleven-alabaster lg:py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-2xl font-extrabold text-white sm:text-4xl">
            {tCta("heading")}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base text-eleven-silver">
            {tCta("subheading")}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/register"
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-eleven-mint px-6 text-base font-bold text-eleven-obsidian transition hover:bg-eleven-mint/90"
            >
              <span>{tCta("primary")}</span>
              <ArrowIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              href="/packages"
              className="inline-flex h-12 items-center rounded-xl border border-eleven-teal px-6 text-base font-semibold text-eleven-alabaster transition hover:border-eleven-mint hover:text-eleven-mint"
            >
              {tCta("secondary")}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
