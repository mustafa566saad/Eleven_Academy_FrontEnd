import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check, Tag } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { isRtlLocale, type AppLocale } from "@/i18n/routing";
import { formatEGP } from "@/lib/format/currency";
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
  const rtl = isRtlLocale(appLocale);

  const packages = [
    {
      name: rtl ? "معسكر مجاني / حصة تجريبية" : "Free Bootcamp / Trial Class",
      price: 0,
      badge: t("freeLabel"),
      featured: false,
      features: rtl
        ? [
            "حصة تجريبية عملية في البرمجة أو الروبوتات",
            "جولة تعريفية داخل حرم جليم ومقابلة الموجهين",
            "نشاط تحديد المستوى المناسب للعمر",
          ]
        : [
            "Hands-on taster session in Coding or Robotics",
            "Gleem Campus tour & mentor introduction",
            "Short hands-on logic placement activity",
          ],
    },
    {
      name: rtl ? "اشتراك مسار واحد" : "Single Track Subscription",
      price: 1000,
      badge: rtl ? "الأكثر اختياراً" : "Core Track",
      featured: true,
      features: rtl
        ? [
            "4 جلسات حضورية شهرياً (ساعتان لكل جلسة)",
            "كتاب تدريبي مطبوع + بطاقة الطالب Student Pass",
            "حساب كامل على بوابة أكاديمية إليفن + عرض Demo Day",
          ]
        : [
            "4 in-person studio sessions/month (2 hrs each)",
            "Printed track workbook + PVC Student Pass",
            "Full Eleven Academy Portal access + Demo Day",
          ],
    },
    {
      name: rtl ? "باقة مسارين أو الأشقاء (خصم 40%)" : "2-Course or Sibling Bundle",
      price: 1600,
      badge: rtl ? "وفّر 400 ج.م / شهرياً" : "Save 400 EGP / mo",
      featured: false,
      features: rtl
        ? [
            "مساران متزامنان لطالب واحد أو 40% خصم للأخ الثاني",
            "متوسط 800 ج.م فقط لكل مسار أو طالب شهرياً",
            "دفع شهري مرن (كاش / InstaPay / Vodafone Cash)",
          ]
        : [
            "2 concurrent tracks or 40% off the 2nd sibling",
            "Averages 800 EGP per track or child monthly",
            "Flexible monthly Cash / InstaPay / Vodafone Cash",
          ],
    },
  ];

  const discounts = rtl
    ? [
        { title: "خصم الأشقاء", value: "40% خصم للطفل الثاني", rule: "سارٍ طوال العام لأي دفعات نشطة من نفس العائلة" },
        { title: "باقة مسارين معاً", value: "20% خصم إجمالي", rule: "1,600 ج.م بدلاً من 2,000 ج.م عند التسجيل في مسارين" },
        { title: "خصم المدارس والشركاء", value: "20% خصم (800 ج.م/شهرياً)", rule: "لطلاب المدارس والنوادي والمجتمعات الشريكة" },
      ]
    : [
        { title: "Sibling Discount", value: "40% Off 2nd Child", rule: "Ongoing year-round for any 2nd child from the same family" },
        { title: "2-Course Track Bundle", value: "20% Off Total", rule: "1,600 EGP instead of 2,000 EGP for two concurrent tracks" },
        { title: "Partner / School Seat", value: "20% Off (800 EGP/mo)", rule: "Available for students from partner schools & clubs" },
      ];

  const enrollmentSteps = rtl
    ? [
        "الاستفسار واستلام دليل المسارات ثنائي اللغة",
        "زيارة حرم جليم وحضور الحصة التجريبية المجانية",
        "تحديد المستوى المناسب في نفس اليوم",
        "التسجيل الرقمي عبر بوابة إليفن وموافقة ولي الأمر",
        "سداد الاشتراك الشهري وإصدار الإيصال الرقمي في البوابة",
        "استلام حقيبة الترحيب والكتاب المطبوع وبطاقة Student Pass",
        "حضور الجلسة الأولى وتفعيل متابعة الحضور والتقارير",
      ]
    : [
        "Initial inquiry & bilingual Gleem track guide",
        "Campus tour & free hands-on trial session",
        "Same-day logic placement into the right tier",
        "Digital registration on Eleven Portal + guardian consent",
        "Monthly payment (Cash/InstaPay/V-Cash) logged in Portal",
        "Welcome kit, printed workbook & Student Pass issuance",
        "Session 1 check-in with portal attendance & progress tracking",
      ];

  return (
    <div className="bg-eleven-obsidian text-eleven-alabaster">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="max-w-3xl text-start">
          <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-eleven-silver">
            {t("subtitle")}
          </p>
          <p className="mt-4 inline-flex rounded-lg border border-eleven-teal bg-eleven-teal/25 px-3.5 py-2 text-xs font-medium text-eleven-mint">
            {t("noRegistrationFee")}
          </p>
        </div>

        {/* Pricing Tiers */}
        <StaggerGrid className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {packages.map((pkg) => (
            <StaggerItem key={pkg.name} className="h-full">
              <SpotlightCard
                spotlightColor={
                  pkg.featured
                    ? "rgba(0, 254, 162, 0.22)"
                    : "rgba(14, 116, 144, 0.22)"
                }
                className={`h-full rounded-2xl border p-6 text-start ${
                  pkg.featured
                    ? "border-eleven-mint bg-[#111c20] shadow-[0_0_32px_rgba(0,254,162,0.12)]"
                    : "border-eleven-teal/70 bg-[#11181d]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-white">{pkg.name}</h2>
                  <span
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                      pkg.featured
                        ? "bg-eleven-mint text-eleven-obsidian"
                        : "bg-eleven-teal/40 text-eleven-mint"
                    }`}
                  >
                    {pkg.badge}
                  </span>
                </div>

                <div className="mt-6 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-3xl font-extrabold text-white">
                    {pkg.price === 0
                      ? t("freeLabel")
                      : formatEGP(pkg.price, appLocale)}
                  </span>
                  {pkg.price > 0 && (
                    <span className="text-sm text-eleven-silver">
                      {t("perMonth")}
                    </span>
                  )}
                </div>

                <ul className="mt-6 flex-1 space-y-3 border-t border-eleven-teal/40 pt-6">
                  {pkg.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2.5 text-sm text-eleven-alabaster"
                    >
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-eleven-mint"
                        aria-hidden="true"
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8">
                  <Link
                    href="/register"
                    className={`relative flex h-11 w-full items-center justify-center overflow-hidden rounded-xl text-sm font-bold transition ${
                      pkg.featured
                        ? "bg-eleven-mint text-eleven-obsidian hover:bg-eleven-mint/90"
                        : "border border-eleven-teal text-white hover:border-eleven-mint hover:text-eleven-mint"
                    }`}
                  >
                    {pkg.featured && (
                      <span className="shimmer-sweep pointer-events-none absolute inset-0" />
                    )}
                    <span className="relative z-10">
                      {t("startEnrollment")}
                    </span>
                  </Link>
                </div>
              </SpotlightCard>
            </StaggerItem>
          ))}
        </StaggerGrid>

        {/* Active Discounts */}
        <section className="mt-16 text-start">
          <Reveal>
            <h2 className="text-2xl font-bold text-white">
              {t("discountsHeading")}
            </h2>
          </Reveal>
          <StaggerGrid className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {discounts.map((d) => (
              <StaggerItem key={d.title} className="h-full">
                <SpotlightCard
                  spotlightColor="rgba(245, 158, 11, 0.2)"
                  className="h-full rounded-xl border border-eleven-teal/60 bg-[#11181d] p-5"
                >
                  <div className="flex items-center gap-2 text-eleven-gold">
                    <Tag className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="text-sm font-bold">{d.value}</span>
                  </div>
                  <h3 className="mt-2 font-bold text-white">{d.title}</h3>
                  <p className="mt-1 text-sm text-eleven-silver">{d.rule}</p>
                </SpotlightCard>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </section>

        {/* True Sequential Enrollment Flow (7 Steps) */}
        <section className="mt-16 border-t border-eleven-teal/40 pt-14 text-start">
          <Reveal>
            <h2 className="text-2xl font-bold text-white">
              {t("enrollmentStepsHeading")}
            </h2>
          </Reveal>
          <StaggerGrid
            staggerDelay={0.05}
            className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            {enrollmentSteps.map((step, i) => (
              <StaggerItem key={step} className="h-full">
                <SpotlightCard className="h-full rounded-xl border border-eleven-teal/60 bg-[#11181d] p-5">
                  <span className="font-mono text-xs font-semibold text-eleven-mint">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <p className="mt-2 text-sm leading-relaxed text-eleven-alabaster">
                    {step}
                  </p>
                </SpotlightCard>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </section>
      </div>
    </div>
  );
}
