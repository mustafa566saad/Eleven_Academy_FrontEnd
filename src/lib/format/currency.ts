import type { AppLocale } from "@/i18n/routing";

export function formatEGP(
  amount: number | null | undefined,
  locale: AppLocale | string = "ar"
): string {
  const safe = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  const intlLocale = locale === "ar" ? "ar-EG" : "en-EG";
  const decimals = Number.isInteger(safe) ? 0 : 2;
  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}
