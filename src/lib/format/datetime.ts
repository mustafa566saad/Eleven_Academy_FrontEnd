import type { AppLocale } from "@/i18n/routing";

export const CAIRO_TIMEZONE = "Africa/Cairo";

function resolveIntlLocale(locale: AppLocale | string): string {
  return locale === "ar" ? "ar-EG" : "en-GB";
}

/**
 * Parses backend ISO strings safely as UTC even when ASP.NET / SQL Server
 * omits the trailing "Z" designator (e.g. "2026-12-14T10:00:00").
 */
export function parseBackendDate(
  input: string | Date | null | undefined
): Date | null {
  if (!input) return null;
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input;
  }
  const trimmed = input.trim();
  if (!trimmed) return null;

  const normalized = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(
    trimmed
  )
    ? `${trimmed}Z`
    : trimmed;

  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Returns today's calendar date (YYYY-MM-DD) in Africa/Cairo timezone.
 */
export function getCairoTodayIsoDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: CAIRO_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function formatCairoDate(
  isoDateOrUtc: string | Date | null | undefined,
  locale: AppLocale | string = "ar"
): string {
  const date = parseBackendDate(isoDateOrUtc);
  if (!date) return isoDateOrUtc ? String(isoDateOrUtc) : "—";

  return new Intl.DateTimeFormat(resolveIntlLocale(locale), {
    timeZone: CAIRO_TIMEZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatCairoDateTime(
  isoUtc: string | Date | null | undefined,
  locale: AppLocale | string = "ar"
): string {
  const date = parseBackendDate(isoUtc);
  if (!date) return isoUtc ? String(isoUtc) : "—";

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
  isoUtc: string | Date | null | undefined,
  locale: AppLocale | string = "ar"
): string {
  const date = parseBackendDate(isoUtc);
  if (!date) return isoUtc ? String(isoUtc) : "—";

  return new Intl.DateTimeFormat(resolveIntlLocale(locale), {
    timeZone: CAIRO_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
