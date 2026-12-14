"use client";

import { useRef } from "react";
import { m, useScroll, useTransform } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  MapPin,
  Users,
  Wallet,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { BrandLogo } from "@/components/shared/brand-logo";
import { useAuth } from "@/lib/auth/auth-context";
import { getDefaultPortalPath } from "@/lib/auth/rbac";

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
  const { user, isAuthenticated } = useAuth();
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  // Subtle parallax depth on architectural grid & backdrop only
  const gridY = useTransform(scrollYProgress, [0, 1], [0, 42]);
  const emblemY = useTransform(scrollYProgress, [0, 1], [0, 26]);

  const ArrowIcon = rtl ? ArrowLeft : ArrowRight;
  const portalHref =
    isAuthenticated && user ? getDefaultPortalPath(user) : "/login";

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-eleven-obsidian text-eleven-alabaster"
    >
      {/* Subtle Architectural Grid */}
      <m.div
        aria-hidden="true"
        style={{ y: gridY }}
        className="cyber-grid-bg pointer-events-none absolute inset-0 opacity-30 [mask-image:radial-gradient(ellipse_75%_65%_at_65%_40%,#000_25%,transparent_100%)]"
      />

      {/* Restrained Ambient Lighting Behind Brand Emblem */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 end-0 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(0,254,162,0.14)_0%,rgba(5,150,105,0.05)_48%,transparent_72%)] blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Start Column: Editorial Copy & Actions */}
          <div className="order-2 text-start lg:order-1 lg:col-span-7">
            {/* Campus Location Marker */}
            <m.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EXPO_EASE }}
              className="inline-flex items-center gap-2.5 text-sm font-medium text-eleven-mint"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-eleven-teal/80 bg-[#11181d]">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span>{badge}</span>
            </m.div>

            {/* Hero Headline */}
            <m.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: EXPO_EASE }}
              className="mt-6 text-3xl font-extrabold leading-[1.18] tracking-tight text-white sm:text-5xl lg:text-[3.35rem]"
            >
              {title}
            </m.h1>

            {/* Subtitle */}
            <m.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.18, ease: EXPO_EASE }}
              className="mt-6 max-w-xl text-base leading-relaxed text-eleven-silver sm:text-lg"
            >
              {subtitle}
            </m.p>

            {/* Interactive CTAs */}
            <m.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.28, ease: EXPO_EASE }}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <m.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Link
                  href="/courses"
                  className="group relative inline-flex h-12 items-center gap-2.5 overflow-hidden rounded-xl bg-eleven-mint px-7 text-base font-bold text-eleven-obsidian transition hover:bg-eleven-mint/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-mint focus-visible:ring-offset-2 focus-visible:ring-offset-eleven-obsidian"
                >
                  <span className="shimmer-sweep pointer-events-none absolute inset-0" />
                  <span className="relative z-10">{primaryCta}</span>
                  <ArrowIcon
                    className="relative z-10 h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1 rtl:group-hover:-translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </m.div>

              <m.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Link
                  href={portalHref}
                  className="inline-flex h-12 items-center rounded-xl border border-eleven-teal bg-[#11181d] px-6 text-base font-semibold text-eleven-alabaster transition hover:border-eleven-mint hover:text-eleven-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-mint"
                >
                  {secondaryCta}
                </Link>
              </m.div>
            </m.div>
          </div>

          {/* End Column: Commanding Large Brand Showcase */}
          <m.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.12, ease: EXPO_EASE }}
            style={{ y: emblemY }}
            className="order-1 flex items-center justify-center lg:order-2 lg:col-span-5 lg:justify-end"
          >
            <div className="relative flex w-full max-w-[360px] flex-col items-center justify-center sm:max-w-[400px] lg:max-w-[420px]">
              {/* Architectural Corner Frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2 rounded-3xl border border-eleven-teal/35 bg-gradient-to-b from-[#11181d]/80 via-[#0c1216]/60 to-transparent"
              />
              {/* Precision Corner Ticks */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute start-2 top-2 h-6 w-6 rounded-ss-3xl border-s-2 border-t-2 border-eleven-mint/70"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute end-2 bottom-2 h-6 w-6 rounded-ee-3xl border-b-2 border-e-2 border-eleven-mint/70"
              />

              {/* Subtle Soft Backlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-10 rounded-full bg-[radial-gradient(circle,rgba(0,254,162,0.16)_0%,transparent_68%)] blur-2xl"
              />

              {/* Large Crisp Cyber-Quills Emblem */}
              <div className="relative z-10 flex flex-col items-center px-8 py-10 sm:px-10 sm:py-12">
                <div className="hero-emblem-float">
                  <BrandLogo
                    variant="hero-mark"
                    className="h-52 w-52 drop-shadow-[0_18px_36px_rgba(0,0,0,0.65)] sm:h-64 sm:w-64 lg:h-72 lg:w-72"
                    priority
                  />
                </div>

                {/* Understated Brand Wordmark Strip */}
                <div className="mt-6 flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="h-px w-8 bg-eleven-teal/80"
                  />
                  <BrandLogo
                    variant="wordmark-dark"
                    className="h-6 w-auto opacity-95"
                    priority
                  />
                  <span
                    aria-hidden="true"
                    className="h-px w-8 bg-eleven-teal/80"
                  />
                </div>
              </div>
            </div>
          </m.div>
        </div>

        {/* Architectural Studio Metrics Strip */}
        <m.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4, ease: EXPO_EASE }}
          className="mt-14 grid grid-cols-1 gap-6 border-t border-eleven-teal/45 pt-8 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-eleven-teal/35 rtl:sm:divide-x-reverse"
        >
          {[
            { icon: Users, label: statCohort },
            { icon: Award, label: statRatio },
            { icon: Wallet, label: statModel },
          ].map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className={`flex items-center gap-3.5 text-start ${
                  idx === 0 ? "sm:pe-6" : idx === 1 ? "sm:px-6" : "sm:ps-6"
                }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-eleven-teal/60 bg-[#11181d] text-eleven-mint">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="text-sm font-medium text-eleven-alabaster">
                  {stat.label}
                </span>
              </div>
            );
          })}
        </m.div>
      </div>
    </section>
  );
}
