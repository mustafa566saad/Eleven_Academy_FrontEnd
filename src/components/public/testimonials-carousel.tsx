"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { RemoteImage } from "@/components/shared/remote-image";
import { AnimatePresence, m } from "framer-motion";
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

  const [state, setState] = useState({ index: 0, direction: 1 });
  const [isPaused, setIsPaused] = useState(false);
  const [isHoveredOrFocused, setIsHoveredOrFocused] = useState(false);

  const total = items.length;

  const goNext = useCallback(() => {
    setState((prev) => ({
      index: (prev.index + 1) % total,
      direction: 1,
    }));
  }, [total]);

  const goPrev = useCallback(() => {
    setState((prev) => ({
      index: (prev.index - 1 + total) % total,
      direction: -1,
    }));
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

  const current = items[state.index];
  const photo = buildFileUrl(current.photoUrl ?? current.photoStorageKey);
  const PrevIcon = rtl ? ChevronRight : ChevronLeft;
  const NextIcon = rtl ? ChevronLeft : ChevronRight;
  const slideOffset = (rtl ? -1 : 1) * state.direction * 36;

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
      className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-md sm:p-10"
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
          {t("slideStatus", { current: state.index + 1, total })}
        </span>
      </div>

      <div className="relative mt-6 min-h-[140px]">
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={current.id}
            initial={{ opacity: 0, x: slideOffset }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -slideOffset }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <blockquote className="wrap-anywhere text-lg leading-relaxed text-foreground sm:text-xl">
              &ldquo;{current.content}&rdquo;
            </blockquote>

            <div className="mt-8 flex items-center gap-3.5">
              {photo ? (
                <RemoteImage
                  src={photo}
                  alt={current.authorName ?? "Community member"}
                  width={48}
                  height={48}
                  className="h-12 w-12 shrink-0 rounded-full border border-border object-cover"
                  fallback={
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-eleven-obsidian text-sm font-bold text-eleven-mint">
                      {(current.authorName ?? "E").slice(0, 1).toUpperCase()}
                    </div>
                  }
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-eleven-obsidian text-sm font-bold text-eleven-mint">
                  {(current.authorName ?? "E").slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 wrap-anywhere text-start">
                <p className="font-bold text-foreground">
                  {current.authorName}
                </p>
                {current.authorTitle && (
                  <p className="text-sm text-muted-foreground">
                    {current.authorTitle}
                  </p>
                )}
              </div>
            </div>
          </m.div>
        </AnimatePresence>
      </div>

      {total > 1 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
          <div className="flex flex-wrap items-center gap-1.5">
            {items.map((item, i) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setState({
                    index: i,
                    direction: i >= state.index ? 1 : -1,
                  })
                }
                aria-label={t("slideStatus", { current: i + 1, total })}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  i === state.index
                    ? "w-7 bg-eleven-emerald"
                    : "w-2 bg-border hover:bg-muted-foreground/50"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <m.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={goPrev}
              aria-label={t("previous")}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-background text-foreground transition hover:border-eleven-emerald hover:text-eleven-emerald focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-emerald cursor-pointer"
            >
              <PrevIcon className="h-5 w-5" aria-hidden="true" />
            </m.button>
            <m.button
              whileTap={{ scale: 0.94 }}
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
            </m.button>
            <m.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={goNext}
              aria-label={t("next")}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-background text-foreground transition hover:border-eleven-emerald hover:text-eleven-emerald focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-emerald cursor-pointer"
            >
              <NextIcon className="h-5 w-5" aria-hidden="true" />
            </m.button>
          </div>
        </div>
      )}
    </div>
  );
}
