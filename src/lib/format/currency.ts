import type { AppLocale } from "@/i18n/routing";

export function formatEGP(
  amount: number,
  locale: AppLocale | string = "ar"
): string {
  const intlLocale = locale === "ar" ? "ar-EG" : "en-EG";
  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}
