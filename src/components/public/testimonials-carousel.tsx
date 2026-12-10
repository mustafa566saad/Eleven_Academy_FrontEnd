"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Quote,
} from "lucide-react";
import { buildFileUrl } from "@/lib/api/client";
import { isRtlLocale } from "@/i18n/routing";
import type { TestimonialDto } from "@/types/public";

interface TestimonialsCarouselProps {
  items: TestimonialDto[];
}

export function TestimonialsCarousel({ items }: TestimonialsCarouselProps) {
  const t = useTranslations("public.testimonials");
  const locale = useLocale();
  const rtl = isRtlLocale(locale);

  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHoveredOrFocused, setIsHoveredOrFocused] = useState(false);

  const total = items.length;

  const goNext = useCallback(() => {
    setIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    setIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    if (total <= 1 || isPaused || isHoveredOrFocused) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const timer = window.setInterval(goNext, 6500);
    return () => window.clearInterval(timer);
  }, [total, isPaused, isHoveredOrFocused, goNext]);

  if (total === 0) return null;

  const current = items[index];
  const photo = buildFileUrl(current.photoUrl ?? current.photoStorageKey);
  const PrevIcon = rtl ? ChevronRight : ChevronLeft;
  const NextIcon = rtl ? ChevronLeft : ChevronRight;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={t("heading")}
      onMouseEnter={() => setIsHoveredOrFocused(true)}
      onMouseLeave={() => setIsHoveredOrFocused(false)}
      onFocus={() => setIsHoveredOrFocused(true)}
      onBlur={() => setIsHoveredOrFocused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          if (rtl) goPrev();
          else goNext();
        }
        if (e.key === "ArrowLeft") {
          if (rtl) goNext();
          else goPrev();
        }
      }}
      className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-6 sm:p-10 shadow-sm"
    >
      <div className="flex items-start justify-between gap-4">
        <Quote
          className="h-8 w-8 shrink-0 text-eleven-emerald"
          aria-hidden="true"
        />
        <span
          aria-live="polite"
          className="text-xs font-medium text-muted-foreground tabular-nums"
        >
          {t("slideStatus", { current: index + 1, total })}
        </span>
      </div>

      <blockquote className="mt-6 text-lg leading-relaxed text-foreground sm:text-xl">
        &ldquo;{current.content}&rdquo;
      </blockquote>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
        <div className="flex items-center gap-3.5">
          {photo ? (
            <Image
              src={photo}
              alt={current.authorName ?? "Community member"}
              width={48}
              height={48}
              className="h-12 w-12 rounded-full object-cover border border-border"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-eleven-obsidian text-sm font-bold text-eleven-mint">
              {(current.authorName ?? "E").slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="text-start">
            <p className="font-bold text-foreground">{current.authorName}</p>
            {current.authorTitle && (
              <p className="text-sm text-muted-foreground">
                {current.authorTitle}
              </p>
            )}
          </div>
        </div>

        {total > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              aria-label={t("previous")}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-background text-foreground transition hover:border-eleven-emerald hover:text-eleven-emerald focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-emerald cursor-pointer"
            >
              <PrevIcon className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? t("play") : t("pause")}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-background text-foreground transition hover:border-eleven-emerald hover:text-eleven-emerald focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-emerald cursor-pointer"
            >
              {isPaused ? (
                <Play className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Pause className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={t("next")}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-background text-foreground transition hover:border-eleven-emerald hover:text-eleven-emerald focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-emerald cursor-pointer"
            >
              <NextIcon className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
