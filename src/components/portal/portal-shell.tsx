"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  Bell,
  BookOpen,
  CalendarCheck,
  CreditCard,
  FileText,
  GraduationCap,
  House,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  ShieldCheck,
  Tag,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import {
  canAccessAdmin,
  getDefaultPortalPath,
  PERMISSIONS,
  ROLES,
} from "@/lib/auth/rbac";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  visible: boolean;
}

export function PortalShell({ children }: { children: ReactNode }) {
  const { user, isLoading, sessionPaused, logout, hasRole, hasPermission, hasAnyPermission } =
    useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const admissions = useTranslations("admissions");
  const tNav = useTranslations("nav");
  const tStudent = useTranslations("portal.student");
  const tInstructor = useTranslations("portal.instructor");
  const tAdmin = useTranslations("portal.admin");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!sidebarOpen) return;
    const desktop = window.matchMedia("(min-width: 64rem)");
    const opener = menuButton.current;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setSidebarOpen(false);
      if (event.key !== "Tab") return;
      const controls = closeButton.current
        ?.closest("aside")
        ?.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)");
      if (!controls?.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
    function handleResize() {
      if (desktop.matches) setSidebarOpen(false);
    }
    desktop.addEventListener("change", handleResize);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = originalOverflow;
      desktop.removeEventListener("change", handleResize);
      document.removeEventListener("keydown", handleKey);
      if (!desktop.matches) opener?.focus();
    };
  }, [sidebarOpen]);

  const isAdmin = canAccessAdmin(user);
  const isInstructor = hasRole(ROLES.INSTRUCTOR);
  const isStudent = hasRole(ROLES.STUDENT) || (!isAdmin && !isInstructor);

  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isInstructorRoute =
    pathname === "/instructor" || pathname.startsWith("/instructor/");

  const unauthorizedForRoute =
    Boolean(user) &&
    ((isAdminRoute && !isAdmin) ||
      (isInstructorRoute && !isInstructor && !isAdmin));

  useEffect(() => {
    if (isLoading || sessionPaused) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (unauthorizedForRoute) {
      router.replace(getDefaultPortalPath(user));
    }
  }, [isLoading, sessionPaused, user, unauthorizedForRoute, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground">
        <div className="w-full max-w-md space-y-4">
          <div className="h-8 w-44 animate-pulse rounded-lg bg-muted" />
          <div className="h-28 animate-pulse rounded-xl border border-border bg-card" />
          <div className="h-28 animate-pulse rounded-xl border border-border bg-card" />
        </div>
      </div>
    );
  }

  if (!user || unauthorizedForRoute) {
    return null;
  }

  const navItems: NavItem[] = [
    {
      href: "/",
      label: tNav("home"),
      icon: House,
      visible: true,
    },
    {
      href: "/student",
      label: tStudent("dashboard"),
      icon: LayoutDashboard,
      visible: isStudent,
    },
    {
      href: "/student/enrollment-requests",
      label: admissions("myRequests"),
      icon: FileText,
      visible: hasRole(ROLES.STUDENT),
    },
    {
      href: "/student/enrollments",
      label: tStudent("enrollments"),
      icon: BookOpen,
      visible: isStudent,
    },
    {
      href: "/student/payments",
      label: tStudent("payments"),
      icon: CreditCard,
      visible: isStudent,
    },
    {
      href: "/student/attendance",
      label: tStudent("attendance"),
      icon: CalendarCheck,
      visible: isStudent,
    },
    {
      href: "/student/progress",
      label: tStudent("progress"),
      icon: TrendingUp,
      visible: isStudent,
    },
    {
      href: "/student/notifications",
      label: tStudent("notifications"),
      icon: Bell,
      visible: isStudent,
    },
    {
      href: "/instructor",
      label: tInstructor("dashboard"),
      icon: GraduationCap,
      visible: isInstructor,
    },
    {
      href: "/admin",
      label: tAdmin("dashboard"),
      icon: LayoutDashboard,
      visible: isAdmin,
    },
    {
      href: "/admin/users",
      label: tAdmin("users"),
      icon: Users,
      visible: hasAnyPermission([
        PERMISSIONS.USERS_READ,
        PERMISSIONS.ROLES_MANAGE,
      ]),
    },
    {
      href: "/admin/catalog/courses",
      label: tAdmin("courses"),
      icon: BookOpen,
      visible: hasPermission(PERMISSIONS.COURSES_READ),
    },
    {
      href: "/admin/catalog/instructors",
      label: tAdmin("instructors"),
      icon: UserCheck,
      visible: hasPermission(PERMISSIONS.INSTRUCTORS_READ),
    },
    {
      href: "/admin/catalog/cohorts",
      label: tAdmin("cohorts"),
      icon: Layers,
      visible: hasPermission(PERMISSIONS.COHORTS_READ),
    },
    {
      href: "/admin/catalog/pricing",
      label: tAdmin("pricing"),
      icon: Tag,
      visible: hasPermission(PERMISSIONS.PRICING_READ),
    },
    {
      href: "/admin/promotions",
      label: admissions("promotions"),
      icon: Tag,
      visible: hasAnyPermission([
        PERMISSIONS.PRICING_READ,
        PERMISSIONS.PRICING_WRITE,
      ]),
    },
    {
      href: "/admin/enrollment-requests",
      label: admissions("admissions"),
      icon: FileText,
      visible: hasAnyPermission([
        PERMISSIONS.ADMISSIONS_READ,
        PERMISSIONS.ADMISSIONS_REPORTS,
      ]),
    },
    {
      href: "/admin/notifications",
      label: tStudent("notifications"),
      icon: Bell,
      visible: isAdmin,
    },
    {
      href: "/admin/enrollments",
      label: tAdmin("enrollments"),
      icon: CreditCard,
      visible: hasAnyPermission([
        PERMISSIONS.ENROLLMENTS_READ,
        PERMISSIONS.PAYMENTS_READ,
      ]),
    },
    {
      href: "/admin/cms",
      label: tAdmin("cms"),
      icon: FileText,
      visible: hasAnyPermission([
        PERMISSIONS.SITE_SETTINGS_MANAGE,
        PERMISSIONS.FAQ_MANAGE,
        PERMISSIONS.TESTIMONIALS_MANAGE,
        PERMISSIONS.GALLERY_MANAGE,
      ]),
    },
    {
      href: "/admin/announcements",
      label: tAdmin("announcements"),
      icon: Megaphone,
      visible: hasAnyPermission([
        PERMISSIONS.ANNOUNCEMENTS_READ,
        PERMISSIONS.ANNOUNCEMENTS_WRITE,
      ]),
    },
    {
      href: "/admin/audit-logs",
      label: tAdmin("auditLogs"),
      icon: ShieldCheck,
      visible: hasPermission(PERMISSIONS.AUDIT_LOGS_READ),
    },
  ].filter((item) => item.visible);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        id="portal-navigation"
        role={sidebarOpen ? "dialog" : undefined}
        aria-label={tNav("navigation")}
        aria-modal={sidebarOpen || undefined}
        className={cn(
          "fixed inset-y-0 start-0 z-40 flex w-64 flex-col border-e border-eleven-teal/60 bg-eleven-obsidian text-eleven-alabaster transition-transform lg:static lg:translate-x-0",
          sidebarOpen
            ? "translate-x-0"
            : "max-lg:invisible max-lg:-translate-x-full max-lg:rtl:translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-eleven-teal/50 px-4">
          <Link href="/" className="flex items-center gap-2">
            <BrandLogo variant="lockup-dark" className="h-9 w-auto" />
          </Link>
          <button
            type="button"
            ref={closeButton}
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1.5 text-eleven-silver hover:text-white lg:hidden"
            aria-label={tNav("closeMenu")}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href === "/instructor" &&
                pathname.startsWith("/instructor/")) ||
              (item.href === "/student" &&
                pathname.startsWith("/student/cohorts/")) ||
              (item.href !== "/student" &&
                item.href !== "/instructor" &&
                item.href !== "/admin" &&
                pathname.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-eleven-mint/15 text-eleven-mint"
                    : "text-eleven-silver hover:bg-white/5 hover:text-eleven-amber",
                )}
              >
                <Icon className={cn("h-4 w-4 shrink-0", active && "text-eleven-amber")} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-eleven-teal/50 p-3">
          {user && (
            <div className="mb-3 rounded-lg bg-white/5 px-3 py-2">
              <p className="truncate text-sm font-semibold text-white">
                {user.firstName} {user.lastName}
              </p>
              <p className="truncate text-xs text-eleven-silver">
                {user.email}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-300 transition hover:bg-red-500/10 hover:text-red-200 cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0 rtl:scale-x-[-1]" />
            <span>{tNav("logout")}</span>
          </button>
        </div>
      </aside>

      <div inert={sidebarOpen} className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
          <button
            type="button"
            ref={menuButton}
            aria-expanded={sidebarOpen}
            aria-controls="portal-navigation"
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-2 text-foreground hover:bg-muted lg:hidden"
            aria-label={tNav("openMenu")}
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="ms-auto flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted"
            >
              <House className="size-4 text-eleven-amber" aria-hidden />
              {tNav("home")}
            </Link>
            <LocaleSwitcher />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
