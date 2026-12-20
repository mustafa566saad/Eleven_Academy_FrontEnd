import type { ReactNode } from "react";
import { PortalLink } from "@/components/public/portal-link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowLeft,
  ArrowRight,
  Code2,
  Cpu,
  Layers,
  Rocket,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { isRtlLocale, type AppLocale } from "@/i18n/routing";
import { HeroStage } from "@/components/motion/hero-stage";
import { Reveal, StaggerGrid, StaggerItem } from "@/components/motion/reveal";
import { SpotlightCard } from "@/components/motion/spotlight-card";
import { CourseCard } from "@/components/public/course-card";
import { InstructorCard } from "@/components/public/instructor-card";
import { CampusGallery } from "@/components/public/campus-gallery";
import { TestimonialsCarousel } from "@/components/public/testimonials-carousel";
import { FaqAccordion } from "@/components/public/faq-accordion";
import {
  getFaqItems,
  getGallery,
  getPublicCourses,
  getPublicInstructors,
  getSiteSettings,
  getTestimonials,
} from "@/lib/api/endpoints/public";

function accent(text: ReactNode) {
  return <span className="text-eleven-amber">{text}</span>;
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  const [
    tHero,
    tTracks,
    tCourses,
    tInstructors,
    tGallery,
    tTestimonials,
    tFaq,
    tCta,
    tCommon,
  ] = await Promise.all([
    getTranslations("public.hero"),
    getTranslations("public.tracks"),
    getTranslations("public.featuredCourses"),
    getTranslations("public.featuredInstructors"),
    getTranslations("public.gallery"),
    getTranslations("public.testimonials"),
    getTranslations("public.faq"),
    getTranslations("public.cta"),
    getTranslations("common"),
  ]);

  const [settings, coursesPage, instructorsPage, gallery, testimonials, faqItems] =
    await Promise.all([
      getSiteSettings(appLocale),
      getPublicCourses(appLocale, { page: 1, pageSize: 6 }),
      getPublicInstructors(appLocale, 1, 8),
      getGallery(),
      getTestimonials(appLocale),
      getFaqItems(appLocale),
    ]);

  const featuredInstructors = instructorsPage.items.filter((inst) =>
    inst.name?.trim()
  );

  const rtl = isRtlLocale(appLocale);
  const ArrowIcon = rtl ? ArrowLeft : ArrowRight;

  const heroTitle = settings["hero.title"] || tHero("title");
  const phrase = tHero("titleAccent");
  const phraseIndex = heroTitle.indexOf(phrase);
  const heroSubtitle = settings["hero.subtitle"] || tHero("subtitle");

  const faculties = [
    {
      title: tTracks("codeTitle"),
      desc: tTracks("codeDesc"),
      tiers: tTracks("codeTiers"),
      icon: Code2,
      accentBorder: "border-t-eleven-mint",
      iconColor: "text-eleven-mint",
      spotlight: "rgba(0, 254, 162, 0.16)",
    },
    {
      title: tTracks("roboticsTitle"),
      desc: tTracks("roboticsDesc"),
      tiers: tTracks("roboticsTiers"),
      icon: Cpu,
      accentBorder: "border-t-track-ai",
      iconColor: "text-track-ai",
      spotlight: "rgba(14, 116, 144, 0.28)",
    },
    {
      title: tTracks("designTitle"),
      desc: tTracks("designDesc"),
      tiers: tTracks("designTiers"),
      icon: Layers,
      accentBorder: "border-t-track-design",
      iconColor: "text-track-design",
      spotlight: "rgba(139, 92, 246, 0.24)",
    },
    {
      title: tTracks("foundersTitle"),
      desc: tTracks("foundersDesc"),
      tiers: tTracks("foundersTiers"),
      icon: Rocket,
      accentBorder: "border-t-eleven-gold",
      iconColor: "text-eleven-gold",
      spotlight: "rgba(245, 158, 11, 0.22)",
    },
  ];

  return (
    <div>
      {/* 1. Cinematic Obsidian Hero Stage (Parallax + Levitating Emblem + Shimmer CTA) */}
      <HeroStage
        rtl={rtl}
        badge={tHero("badge")}
        title={phraseIndex < 0 ? heroTitle : (
          <>
            {heroTitle.slice(0, phraseIndex)}
            <span className="whitespace-nowrap text-eleven-amber">{phrase}</span>
            {heroTitle.slice(phraseIndex + phrase.length)}
          </>
        )}
        subtitle={heroSubtitle}
        primaryCta={tHero("primaryCta")}
        secondaryCta={tHero("secondaryCta")}
        statCohort={tHero.rich("statCohort", { accent })}
        statRatio={tHero("statRatio")}
        statModel={tHero.rich("statModel", { accent })}
      />

      {/* 2. Four Modular Faculties with Track-Colored Interactive Spotlights */}
      <section className="border-t border-eleven-teal/40 bg-[#0d1317] py-16 text-eleven-alabaster lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-2xl text-start">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">
              {tTracks.rich("heading", { accent })}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-eleven-silver">
              {tTracks("subheading")}
            </p>
          </Reveal>

          <StaggerGrid className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {faculties.map((track) => {
              const Icon = track.icon;
              return (
                <StaggerItem key={track.title} className="h-full">
                  <SpotlightCard
                    spotlightColor={track.spotlight}
                    className={`h-full rounded-xl border border-eleven-teal/60 border-t-2 ${track.accentBorder} bg-eleven-obsidian p-6 text-start transition-colors hover:border-eleven-mint/50`}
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
                  </SpotlightCard>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </div>
      </section>

      {/* 3. Live Published Courses */}
      <section className="border-t border-eleven-teal/40 bg-eleven-obsidian py-16 text-eleven-alabaster lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl text-start">
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                {tCourses.rich("heading", { accent })}
              </h2>
              <p className="mt-2 text-base text-eleven-silver">
                {tCourses("subheading")}
              </p>
            </div>
            <Link
              href="/courses"
              className="group inline-flex h-11 items-center gap-2 rounded-lg border border-eleven-teal px-4 text-sm font-semibold text-eleven-mint transition hover:border-eleven-mint"
            >
              <span>{tCourses("viewCatalog")}</span>
              <ArrowIcon
                className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1 rtl:group-hover:-translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </Reveal>

          {coursesPage.items.length > 0 ? (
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
          ) : (
            <Reveal className="mt-10">
              <SpotlightCard
                lift={false}
                className="rounded-xl border border-eleven-teal/60 bg-[#11181d] p-8 text-center"
              >
                <h3 className="text-lg font-bold text-white">
                  {tCourses("emptyTitle")}
                </h3>
                <p className="mx-auto mt-2 max-w-lg text-sm text-eleven-silver">
                  {tCourses("emptyDesc")}
                </p>
                <div className="mt-6">
                  <PortalLink register className="inline-flex h-11 items-center rounded-lg bg-eleven-mint px-5 text-sm font-bold text-eleven-obsidian transition hover:bg-eleven-mint/90" />
                </div>
              </SpotlightCard>
            </Reveal>
          )}
        </div>
      </section>

      {/* 4. Mentors & Instructors (when published) */}
      {featuredInstructors.length > 0 && (
        <section className="border-t border-eleven-teal/40 bg-[#0d1317] py-16 text-eleven-alabaster lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                {tInstructors("heading")}
              </h2>
              <p className="mt-2 text-base text-eleven-silver">
                {tInstructors("subheading")}
              </p>
            </Reveal>

            <StaggerGrid className="mt-12 flex flex-wrap items-start justify-center gap-x-8 gap-y-10 sm:gap-x-12">
              {featuredInstructors.map((inst) => (
                <StaggerItem key={inst.id} className="w-48 sm:w-56">
                  <InstructorCard instructor={inst} />
                </StaggerItem>
              ))}
            </StaggerGrid>

            <Reveal delay={0.1} className="mt-12 flex justify-center">
              <Link
                href="/instructors"
                className="group inline-flex h-11 items-center gap-2 rounded-lg border border-eleven-teal px-5 text-sm font-semibold text-eleven-mint transition hover:border-eleven-mint"
              >
                <span>{tInstructors("viewAll")}</span>
                <ArrowIcon
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1 rtl:group-hover:-translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </Reveal>
          </div>
        </section>
      )}

      {/* 5. Campus Gallery (when published) */}
      {gallery.length > 0 && (
        <section className="border-t border-eleven-teal/40 bg-eleven-obsidian py-16 text-eleven-alabaster lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal className="mb-10 max-w-2xl text-start">
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                {tGallery("heading")}
              </h2>
              <p className="mt-2 text-base text-eleven-silver">
                {tGallery("subheading")}
              </p>
            </Reveal>
            <CampusGallery items={gallery} />
          </div>
        </section>
      )}

      {/* 5. Verified Testimonials (Unified Obsidian Dark Surface) */}
      {testimonials.length > 0 && (
        <section className="border-t border-eleven-teal/40 bg-eleven-obsidian py-16 text-foreground lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal className="mx-auto mb-10 max-w-2xl text-center">
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                {tTestimonials("heading")}
              </h2>
              <p className="mt-2 text-base text-eleven-silver">
                {tTestimonials("subheading")}
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <TestimonialsCarousel items={testimonials} />
            </Reveal>
          </div>
        </section>
      )}

      {/* 6. FAQ Accordion (Unified Obsidian Dark Surface) */}
      {faqItems.length > 0 && (
        <section className="border-t border-eleven-teal/40 bg-[#0d1317] py-16 text-foreground lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal className="mx-auto mb-10 max-w-2xl text-center">
              <h2 className="text-2xl font-bold text-white sm:text-3xl">
                {tFaq("heading")}
              </h2>
              <p className="mt-2 text-base text-eleven-silver">
                {tFaq("subheading")}
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <FaqAccordion items={faqItems} />
            </Reveal>
          </div>
        </section>
      )}

      {/* 7. Final Conversion CTA with Ambient Glow */}
      <section className="relative overflow-hidden border-t border-eleven-teal/60 bg-eleven-obsidian py-16 text-eleven-alabaster lg:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_bottom_center,rgba(0,254,162,0.14),transparent_60%)]"
        />
        <Reveal className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-2xl font-extrabold text-white sm:text-4xl">
            {tCta.rich("heading", { accent })}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base text-eleven-silver">
            {tCta("subheading")}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <PortalLink register className="inline-flex min-h-12 max-w-full justify-center py-2 items-center gap-2 overflow-hidden rounded-xl bg-eleven-mint px-6 text-base font-bold text-eleven-obsidian shadow-[0_0_24px_rgba(0,254,162,0.28)] transition hover:bg-eleven-mint/90" />
            <Link
              href="/packages"
              className="inline-flex h-12 items-center rounded-xl border border-eleven-teal px-6 text-base font-semibold text-eleven-alabaster transition hover:border-eleven-mint hover:text-eleven-mint"
            >
              {tCta("secondary")}
            </Link>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
