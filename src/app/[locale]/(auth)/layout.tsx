import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { Reveal } from "@/components/motion/reveal";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-eleven-obsidian text-eleven-alabaster">
      <div
        aria-hidden="true"
        className="cyber-grid-bg pointer-events-none absolute inset-0 opacity-35"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_center,rgba(0,254,162,0.16),transparent_50%)]"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <Link href="/">
          <BrandLogo variant="lockup-dark" className="h-10 w-auto" priority />
        </Link>
        <LocaleSwitcher />
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <Reveal
          y={20}
          scale={0.97}
          duration={0.5}
          className="w-full max-w-md rounded-2xl border border-eleven-teal/80 bg-[#11181d]/95 p-6 shadow-[0_0_40px_rgba(0,254,162,0.08)] backdrop-blur-md sm:p-8"
        >
          {children}
        </Reveal>
      </main>
    </div>
  );
}
