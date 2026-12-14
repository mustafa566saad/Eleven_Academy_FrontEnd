"use client";

import { useRef, type MouseEvent, type ReactNode } from "react";
import { m, useMotionTemplate, useMotionValue } from "framer-motion";
import { cn } from "@/lib/utils";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
  lift?: boolean;
}

export function SpotlightCard({
  children,
  className,
  spotlightColor = "rgba(0, 254, 162, 0.16)",
  lift = true,
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const opacity = useMotionValue(0);

  const background = useMotionTemplate`radial-gradient(420px circle at ${mouseX}px ${mouseY}px, ${spotlightColor}, transparent 65%)`;

  function handleMouseEnter(e: MouseEvent<HTMLDivElement>) {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    rectRef.current = rect;
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
    opacity.set(1);
  }

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    const rect = rectRef.current ?? ref.current?.getBoundingClientRect();
    if (!rect) return;
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  }

  function handleMouseLeave() {
    rectRef.current = null;
    opacity.set(0);
  }

  return (
    <m.div
      ref={ref}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      whileHover={lift ? { y: -6 } : undefined}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      className={cn("relative overflow-hidden", className)}
    >
      <m.div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-[inherit] transition-opacity duration-300"
        style={{ opacity, background }}
      />
      <div className="relative z-10 flex h-full flex-col">{children}</div>
    </m.div>
  );
}
