import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, ArrowRight, Code2, Cpu, Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { BrandLogo } from "@/components/shared/brand-logo";
import { isRtlLocale } from "@/i18n/routing";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const tHero = await getTranslations("hero");
  const tBrand = await getTranslations("brand");
  const rtl = isRtlLocale(locale);
  const ArrowIcon = rtl ? ArrowLeft : ArrowRight;

  return (
    <section className="relative overflow-hidden bg-eleven-obsidian text-eleven-alabaster">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_center,rgba(0,254,162,0.14),transparent_55%)]" />

      <div className="relative mx-auto flex max-w-7xl flex-col items-center px-4 py-20 text-center sm:px-6 lg:px-8 lg:py-28">
        <span className="inline-flex items-center gap-2 rounded-full border border-eleven-teal bg-eleven-teal/30 px-4 py-1.5 text-xs font-medium text-eleven-mint">
          <Sparkles className="h-3.5 w-3.5" />
          {tHero("badge")}
        </span>

        <div className="mt-8">
          <BrandLogo
            variant="mark-color"
            className="mx-auto h-20 w-20"
            priority
          />
        </div>

        <h1 className="mt-6 max-w-4xl text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
          {tHero("title")}
        </h1>

        <p className="mt-5 max-w-2xl text-base text-eleven-silver sm:text-lg">
          {tHero("subtitle")}
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/courses"
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-eleven-mint px-6 text-base font-bold text-eleven-obsidian shadow-lg shadow-eleven-mint/15 transition hover:bg-eleven-mint/90"
          >
            <span>{tHero("primaryCta")}</span>
            <ArrowIcon className="h-4 w-4" />
          </Link>
          <Link
            href="/login"
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-eleven-teal bg-eleven-teal/20 px-6 text-base font-semibold text-eleven-alabaster transition hover:border-eleven-mint hover:text-eleven-mint"
          >
            {tHero("secondaryCta")}
          </Link>
        </div>

        <div className="mt-16 grid w-full max-w-4xl grid-cols-1 gap-4 text-start sm:grid-cols-3">
          <div className="rounded-xl border border-eleven-teal/60 bg-white/[0.03] p-5">
            <Code2 className="h-6 w-6 text-eleven-mint" />
            <h2 className="mt-3 text-base font-bold text-white">
              Eleven Code
            </h2>
            <p className="mt-1 text-sm text-eleven-silver">
              {rtl
                ? "مسارات البرمجة وهندسة البرمجيات للصغار والناشئين والمحترفين."
                : "AI-Native Programming & Software Engineering for Kids, Teens & Adults."}
            </p>
          </div>
          <div className="rounded-xl border border-eleven-teal/60 bg-white/[0.03] p-5">
            <Cpu className="h-6 w-6 text-track-ai" />
            <h2 className="mt-3 text-base font-bold text-white">
              Eleven Robotics & AI
            </h2>
            <p className="mt-1 text-sm text-eleven-silver">
              {rtl
                ? "تطبيق عملي بالروبوتات (LEGO SPIKE، micro:bit، Arduino) والذكاء الاصطناعي."
                : "Hands-on Robotics (LEGO SPIKE, micro:bit, Arduino) & Applied AI."}
            </p>
          </div>
          <div className="rounded-xl border border-eleven-teal/60 bg-white/[0.03] p-5">
            <Sparkles className="h-6 w-6 text-eleven-gold" />
            <h2 className="mt-3 text-base font-bold text-white">
              {tBrand("slogan")}
            </h2>
            <p className="mt-1 text-sm text-eleven-silver">
              {rtl
                ? "مجموعات صغيرة (5–10 طلاب) مع موجه متخصص وعرض مشاريع Demo Day."
                : "Small studio cohorts (5–10 students), dedicated mentors & live Demo Day."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
