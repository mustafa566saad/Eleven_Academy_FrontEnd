"use client";

import { motion, useScroll, useSpring } from "framer-motion";

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-50 h-[3px] origin-left rtl:origin-right bg-gradient-to-r rtl:bg-gradient-to-l from-eleven-emerald via-eleven-mint to-track-ai shadow-[0_0_12px_rgba(0,254,162,0.75)]"
    />
  );
}
