"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { BrandLogo } from "@/components/shared/brand-logo";

const EXPO_EASE = [0.22, 1, 0.36, 1] as const;

interface HeroStageProps {
  rtl: boolean;
  badge: string;
  title: string;
  subtitle: string;
  primaryCta: string;
  secondaryCta: string;
  statCohort: string;
  statRatio: string;
  statModel: string;
}

export function HeroStage({
  rtl,
  badge,
  title,
  subtitle,
  primaryCta,
  secondaryCta,
  statCohort,
  statRatio,
  statModel,
}: HeroStageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  // Parallax background layers only (never parallax body copy)
  const orbY1 = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const orbY2 = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const gridY = useTransform(scrollYProgress, [0, 1], [0, 45]);

  const ArrowIcon = rtl ? ArrowLeft : ArrowRight;

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-eleven-obsidian text-eleven-alabaster"
    >
      {/* Parallax Cyber Grid */}
      <motion.div
        aria-hidden="true"
        style={{ y: gridY }}
        className="cyber-grid-bg pointer-events-none absolute inset-0 opacity-40"
      />

      {/* Ambient Parallax Aurora Orbs */}
      <motion.div
        aria-hidden="true"
        style={{ y: orbY1 }}
        animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -top-32 start-1/2 h-[420px] w-[680px] -translate-x-1/2 rtl:translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(0,254,162,0.22)_0%,rgba(5,150,105,0.08)_45%,transparent_70%)] blur-3xl"
      />
      <motion.div
        aria-hidden="true"
        style={{ y: orbY2 }}
        animate={{ scale: [1.05, 0.95, 1.05], opacity: [0.22, 0.38, 0.22] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -bottom-24 end-10 h-[320px] w-[320px] rounded-full bg-[radial-gradient(circle,rgba(14,116,144,0.32)_0%,transparent_70%)] blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          {/* Levitating Emblem with Orbital Cyber Mint Ring */}
          <motion.div
            initial={{ opacity: 0, scale: 0.78, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.75, ease: EXPO_EASE }}
            className="relative mb-7 flex items-center justify-center"
          >
            <motion.div
              aria-hidden="true"
              animate={{ rotate: 360 }}
              transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
              className="absolute -inset-3 rounded-full border border-dashed border-eleven-mint/35"
            />
            <motion.div
              aria-hidden="true"
              animate={{ scale: [1, 1.18, 1], opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
              className="absolute inset-0 rounded-full bg-eleven-mint/15 blur-xl"
            />
            <motion.div
              animate={{ y: [-4, 4, -4] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              className="relative rounded-2xl border border-eleven-teal/80 bg-[#0d1519]/90 p-3 shadow-[0_0_30px_rgba(0,254,162,0.18)]"
            >
              <BrandLogo
                variant="mark-color"
                className="h-16 w-16 sm:h-20 sm:w-20"
                priority
              />
            </motion.div>
          </motion.div>

          {/* Campus Badge */}
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.12, ease: EXPO_EASE }}
            className="inline-flex items-center gap-2 rounded-full border border-eleven-teal bg-eleven-teal/30 px-4 py-1.5 text-xs font-medium text-eleven-mint backdrop-blur-sm"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{badge}</span>
          </motion.p>

          {/* Hero Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: EXPO_EASE }}
            className="mt-6 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            {title}
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.32, ease: EXPO_EASE }}
            className="mt-5 max-w-2xl text-base leading-relaxed text-eleven-silver sm:text-lg"
          >
            {subtitle}
          </motion.p>

          {/* Interactive CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.44, ease: EXPO_EASE }}
            className="mt-9 flex flex-wrap items-center justify-center gap-4"
          >
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/courses"
                className="group relative inline-flex h-12 items-center gap-2 overflow-hidden rounded-xl bg-eleven-mint px-6 text-base font-bold text-eleven-obsidian shadow-[0_0_24px_rgba(0,254,162,0.3)] transition hover:bg-eleven-mint/95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-mint focus-visible:ring-offset-2 focus-visible:ring-offset-eleven-obsidian"
              >
                <span className="shimmer-sweep pointer-events-none absolute inset-0" />
                <span className="relative z-10">{primaryCta}</span>
                <ArrowIcon
                  className="relative z-10 h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1 rtl:group-hover:-translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </motion.div>

            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/login"
                className="inline-flex h-12 items-center rounded-xl border border-eleven-teal bg-eleven-teal/20 px-6 text-base font-semibold text-eleven-alabaster backdrop-blur-sm transition hover:border-eleven-mint hover:text-eleven-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-mint"
              >
                {secondaryCta}
              </Link>
            </motion.div>
          </motion.div>
        </div>

        {/* Animated Studio Metrics Strip */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.56, ease: EXPO_EASE }}
          className="mt-14 grid grid-cols-1 gap-4 border-t border-eleven-teal/50 pt-8 sm:grid-cols-3"
        >
          {[
            { icon: Users, label: statCohort },
            { icon: Award, label: statRatio },
            { icon: Wallet, label: statModel },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                whileHover={{ y: -2 }}
                className="flex items-center gap-3 rounded-xl border border-eleven-teal/40 bg-white/[0.02] px-4 py-3 text-start backdrop-blur-sm"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-eleven-mint/10 text-eleven-mint">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="text-sm font-medium text-eleven-alabaster">
                  {stat.label}
                </span>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
