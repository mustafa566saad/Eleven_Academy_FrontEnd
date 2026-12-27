"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, m } from "framer-motion";
import { Menu, X } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { getDefaultPortalPath } from "@/lib/auth/rbac";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { cn } from "@/lib/utils";

export function PublicHeader() {
  const tNav = useTranslations("nav");
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuth();
  const menuButton = useRef<HTMLButtonElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: tNav("home") },
    { href: "/courses", label: tNav("courses") },
    { href: "/packages", label: tNav("packages") },
    { href: "/instructors", label: tNav("instructors") },
    { href: "#contact", label: tNav("contactUs") },
  ];

  const portalHref = getDefaultPortalPath(user);
  const portalLabel =
    portalHref === "/admin"
      ? tNav("adminDashboard")
      : portalHref === "/instructor"
        ? tNav("instructorPortal")
        : tNav("studentPortal");

  return (
    <header
      onKeyDown={(event) => {
        if (mobileOpen && event.key === "Escape") {
          setMobileOpen(false);
          menuButton.current?.focus();
        }
      }}
      className="sticky top-0 z-40 border-b border-eleven-teal/60 bg-eleven-obsidian/90 text-eleven-alabaster backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-3 shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-mint"
        >
          <BrandLogo variant="lockup-dark" className="h-10 w-auto" priority />
        </Link>

        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-1 text-sm font-medium"
        >
          {navLinks.map((item) => {
            const NavLink = item.href === "#contact" ? "a" : Link;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
            return (
              <NavLink
                key={item.href}
                href={item.href}
                className={cn(
                  "relative rounded-lg px-3.5 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-mint",
                  active
                    ? "text-eleven-mint"
                    : "text-eleven-silver hover:text-eleven-amber"
                )}
              >
                {active && (
                  <m.span
                    layoutId="public-nav-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 -z-10 rounded-lg border border-eleven-mint/30 bg-eleven-mint/10"
                  />
                )}
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          <LocaleSwitcher />
          <m.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <Link
              href={isAuthenticated ? portalHref : "/login"}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-eleven-mint px-4 text-sm font-bold text-eleven-obsidian shadow-[0_0_16px_rgba(0,254,162,0.22)] transition hover:bg-eleven-mint/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-mint focus-visible:ring-offset-2 focus-visible:ring-offset-eleven-obsidian"
            >
              {isAuthenticated ? portalLabel : tNav("login")}
            </Link>
          </m.div>
        </div>

        {/* Mobile controls (44x44px minimum touch target) */}
        <div className="flex items-center gap-2 lg:hidden">
          <LocaleSwitcher className="h-11 px-3" />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            ref={menuButton}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? tNav("closeMenu") : tNav("openMenu")}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-eleven-teal/70 text-eleven-alabaster transition hover:border-eleven-mint hover:text-eleven-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-mint cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Animated Mobile navigation drawer */}
      <AnimatePresence initial={false}>
        {mobileOpen && (
          <m.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-eleven-teal/60 bg-eleven-obsidian lg:hidden"
          >
            <nav
              aria-label="Mobile Primary"
              className="flex flex-col gap-1 px-4 pb-6 pt-3"
            >
              {navLinks.map((item) => {
                const NavLink = item.href === "#contact" ? "a" : Link;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);
                return (
                  <NavLink
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex h-11 items-center rounded-lg px-3 text-base font-medium transition-colors",
                      active
                        ? "bg-eleven-mint/15 text-eleven-mint"
                        : "text-eleven-silver hover:bg-white/5 hover:text-eleven-amber"
                    )}
                  >
                    {item.label}
                  </NavLink>
                );
              })}
              <div className="mt-3 flex flex-col gap-2 border-t border-eleven-teal/50 pt-3">
                <Link
                  href={isAuthenticated ? portalHref : "/login"}
                  onClick={() => setMobileOpen(false)}
                  className="flex h-11 items-center justify-center rounded-lg bg-eleven-mint px-4 text-sm font-bold text-eleven-obsidian"
                >
                  {isAuthenticated ? portalLabel : tNav("login")}
                </Link>
                {!isAuthenticated && (
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex h-11 items-center justify-center rounded-lg border border-eleven-teal px-4 text-sm font-semibold text-eleven-alabaster"
                  >
                    {tNav("register")}
                  </Link>
                )}
              </div>
            </nav>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  );
}
