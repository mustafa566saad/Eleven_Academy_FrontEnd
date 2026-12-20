"use client";

import { useEffect, useState, type MouseEvent } from "react";
import {
  AnimatePresence,
  m,
  useMotionTemplate,
  useMotionValue,
} from "framer-motion";
import { Code2, Cpu, Layers, MapPin, Rocket } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { BrandLogo } from "@/components/shared/brand-logo";

const EXPO_EASE = [0.22, 1, 0.36, 1] as const;

export interface AuthShowcaseTrack {
  id: "code" | "robotics" | "design" | "founders";
  label: string;
  title: string;
  summary: string;
  meta: string;
}

interface AuthShowcaseProps {
  campus: string;
  headline: string;
  description: string;
  studioLabel: string;
  stats: Array<{ value: string; label: string }>;
  tracks: AuthShowcaseTrack[];
}

const TRACK_STYLES = {
  code: {
    icon: Code2,
    accentText: "text-eleven-mint",
    accentBorder: "border-eleven-mint/45",
    accentBg: "bg-eleven-mint/12",
    dot: "bg-eleven-mint",
  },
  robotics: {
    icon: Cpu,
    accentText: "text-[#38bdf8]",
    accentBorder: "border-[#0e7490]/60",
    accentBg: "bg-[#0e7490]/20",
    dot: "bg-[#38bdf8]",
  },
  design: {
    icon: Layers,
    accentText: "text-[#c084fc]",
    accentBorder: "border-track-design/55",
    accentBg: "bg-track-design/18",
    dot: "bg-[#c084fc]",
  },
  founders: {
    icon: Rocket,
    accentText: "text-eleven-gold",
    accentBorder: "border-eleven-gold/50",
    accentBg: "bg-eleven-gold/15",
    dot: "bg-eleven-gold",
  },
} as const;

export function AuthShowcase({
  campus,
  headline,
  description,
  studioLabel,
  stats,
  tracks,
}: AuthShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Zero-re-render cursor spotlight
  const mouseX = useMotionValue(280);
  const mouseY = useMotionValue(220);
  const spotlightBg = useMotionTemplate`radial-gradient(460px circle at ${mouseX}px ${mouseY}px, rgba(0, 254, 162, 0.11), transparent 72%)`;

  useEffect(() => {
    if (isPaused || tracks.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % tracks.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [isPaused, tracks.length]);

  function handleMouseMove(e: MouseEvent<HTMLElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  }

  const activeTrack = tracks[activeIndex] ?? tracks[0];
  const activeStyle = TRACK_STYLES[activeTrack.id];
  const ActiveIcon = activeStyle.icon;

  return (
    <aside
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative hidden flex-col justify-between overflow-hidden border-e border-eleven-teal/40 bg-[#0b1115] p-10 lg:col-span-6 lg:flex xl:p-14"
    >
      {/* Interactive Cursor Spotlight */}
      <m.div
        aria-hidden="true"
        style={{ background: spotlightBg }}
        className="pointer-events-none absolute inset-0"
      />

      {/* Architectural Grid with Radial Fade */}
      <div
        aria-hidden="true"
        className="cyber-grid-bg pointer-events-none absolute inset-0 opacity-25 [mask-image:radial-gradient(ellipse_85%_75%_at_35%_35%,#000_25%,transparent_100%)]"
      />

      {/* Soft Ambient Backlight */}
      <div
        aria-hidden="true"
        className="hero-orb-pulse pointer-events-none absolute -top-28 -start-24 h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(0,254,162,0.16)_0%,rgba(5,150,105,0.05)_50%,transparent_72%)] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="hero-orb-pulse-slow pointer-events-none absolute -bottom-24 -end-20 h-[320px] w-[320px] rounded-full bg-[radial-gradient(circle,rgba(14,116,144,0.22)_0%,transparent_70%)] blur-3xl"
      />

      {/* Top Row: Brand Lockup & Campus Location */}
      <m.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EXPO_EASE }}
        className="relative z-10 flex items-center justify-between gap-4"
      >
        <Link href="/" className="inline-flex items-center gap-3">
          <BrandLogo variant="wordmark-dark" className="h-7 w-auto" priority />
        </Link>
        <div className="inline-flex items-center gap-2 rounded-full border border-eleven-teal/65 bg-eleven-obsidian/70 px-3.5 py-1.5 text-xs font-medium text-eleven-alabaster backdrop-blur-sm">
          <MapPin
            className="h-3.5 w-3.5 text-eleven-mint"
            aria-hidden="true"
          />
          <span>{campus}</span>
        </div>
      </m.div>

      {/* Centerpiece: Brand Stage + Interactive Faculty Showcase */}
      <div className="relative z-10 my-8 space-y-8 text-start">
        {/* Emblem + Editorial Headline */}
        <m.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: EXPO_EASE }}
          className="flex items-start gap-5"
        >
          <div className="hero-emblem-float relative shrink-0 rounded-2xl border border-eleven-teal/60 bg-gradient-to-b from-[#131d23] to-[#0a1014] p-3.5 shadow-[0_14px_34px_rgba(0,0,0,0.55)]">
            <BrandLogo variant="hero-mark" className="h-16 w-16 xl:h-20 xl:w-20" priority />
          </div>
          <div className="min-w-0">
            <h2 className="text-2xl font-extrabold leading-snug tracking-tight text-white xl:text-3xl">
              {headline}
            </h2>
            <p className="mt-2.5 max-w-md text-sm leading-relaxed text-eleven-silver">
              {description}
            </p>
          </div>
        </m.div>

        {/* Interactive Studio Faculty Preview Deck */}
        <m.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.18, ease: EXPO_EASE }}
          className="rounded-2xl border border-eleven-teal/55 bg-[#0f171c]/90 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-md"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-eleven-silver">
              {studioLabel}
            </span>
            <span className="flex items-center gap-1.5">
              {tracks.map((track, idx) => (
                <span
                  key={track.id}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === activeIndex
                      ? "w-5 bg-eleven-mint"
                      : "w-1.5 bg-eleven-teal/70"
                  }`}
                />
              ))}
            </span>
          </div>

          {/* Interactive Track Selector Pills */}
          <div className="mb-4 flex flex-wrap gap-2">
            {tracks.map((track, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isSelected
                      ? "text-eleven-obsidian"
                      : "text-eleven-silver hover:text-white"
                  }`}
                >
                  {isSelected && (
                    <m.span
                      layoutId="auth-showcase-track-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-lg bg-eleven-mint"
                    />
                  )}
                  <span className="relative z-10">{track.label}</span>
                </button>
              );
            })}
          </div>

          {/* Animated Active Track Detail Panel */}
          <div className="relative min-h-[126px] overflow-hidden rounded-xl border border-eleven-teal/40 bg-eleven-obsidian/75 p-4">
            <AnimatePresence mode="wait">
              <m.div
                key={activeTrack.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.28, ease: EXPO_EASE }}
                className="flex items-start gap-3.5"
              >
                <div
                  className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${activeStyle.accentBorder} ${activeStyle.accentBg} ${activeStyle.accentText}`}
                >
                  <ActiveIcon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${activeStyle.dot}`}
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-bold text-white">
                      {activeTrack.title}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-eleven-silver">
                    {activeTrack.summary}
                  </p>
                  <p className="mt-3 text-[11px] font-medium text-eleven-alabaster/80">
                    {activeTrack.meta}
                  </p>
                </div>
              </m.div>
            </AnimatePresence>
          </div>
        </m.div>
      </div>

      {/* Bottom Row: Architectural Studio Metrics */}
      <m.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3, ease: EXPO_EASE }}
        className="relative z-10 grid grid-cols-3 gap-4 border-t border-eleven-teal/35 pt-6"
      >
        {stats.map((stat) => (
          <div key={stat.label} className="text-start">
            <p className="font-mono text-lg font-bold tracking-tight text-eleven-amber xl:text-xl">
              {stat.value}
            </p>
            <p className="mt-1 text-xs text-eleven-silver">{stat.label}</p>
          </div>
        ))}
      </m.div>
    </aside>
  );
}
