import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  IBM_Plex_Sans_Arabic,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isRtlLocale, routing } from "@/i18n/routing";
import { AppProviders } from "@/components/providers/app-providers";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-arabic",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  preload: false,
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";
  return {
    title: {
      default: isAr
        ? "أكاديمية إليفن | ارتقِ إلى المستوى الحادي عشر"
        : "Eleven Academy | Level Up to Eleven",
      template: isAr ? "%s | أكاديمية إليفن" : "%s | Eleven Academy",
    },
    description: isAr
      ? "أكاديمية إليفن — تأسيس علمي ومهاري في البرمجة والروبوتات والذكاء الاصطناعي في حرم جليم، الإسكندرية."
      : "Eleven Academy — Mentor-led Software Engineering, Robotics, and AI studios at Gleem Campus, Alexandria.",
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const allMessages = await getMessages();
  const rootMessages = {
    brand: allMessages.brand,
    nav: allMessages.nav,
    common: allMessages.common,
    auth: allMessages.auth,
    public: allMessages.public,
    admissions: allMessages.admissions,
  };
  const dir = isRtlLocale(locale) ? "rtl" : "ltr";

  return (
    <html
      lang={locale}
      dir={dir}
      className={`dark ${plusJakarta.variable} ${ibmPlexArabic.variable} ${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <NextIntlClientProvider locale={locale} messages={rootMessages}>
          <AppProviders>{children}</AppProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
