import type { AppLocale } from "@/i18n/routing";

export const CAIRO_TIMEZONE = "Africa/Cairo";

function resolveIntlLocale(locale: AppLocale | string): string {
  return locale === "ar" ? "ar-EG" : "en-GB";
}

export function formatCairoDate(
  isoDateOrUtc: string | Date,
  locale: AppLocale | string = "ar"
): string {
  const date =
    typeof isoDateOrUtc === "string" ? new Date(isoDateOrUtc) : isoDateOrUtc;
  if (Number.isNaN(date.getTime())) return String(isoDateOrUtc);

  return new Intl.DateTimeFormat(resolveIntlLocale(locale), {
    timeZone: CAIRO_TIMEZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatCairoDateTime(
  isoUtc: string | Date,
  locale: AppLocale | string = "ar"
): string {
  const date = typeof isoUtc === "string" ? new Date(isoUtc) : isoUtc;
  if (Number.isNaN(date.getTime())) return String(isoUtc);

  return new Intl.DateTimeFormat(resolveIntlLocale(locale), {
    timeZone: CAIRO_TIMEZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatCairoTime(
  isoUtc: string | Date,
  locale: AppLocale | string = "ar"
): string {
  const date = typeof isoUtc === "string" ? new Date(isoUtc) : isoUtc;
  if (Number.isNaN(date.getTime())) return String(isoUtc);

  return new Intl.DateTimeFormat(resolveIntlLocale(locale), {
    timeZone: CAIRO_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
