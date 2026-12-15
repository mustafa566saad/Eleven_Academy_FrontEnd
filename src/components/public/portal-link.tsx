"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { getDefaultPortalPath } from "@/lib/auth/rbac";

export function PortalLink({ className, register = false }: {
  className: string;
  register?: boolean;
}) {
  const { user } = useAuth();
  const t = useTranslations("nav");
  const cta = useTranslations("public.cta");
  const href = !user && register ? "/register" : getDefaultPortalPath(user);
  const labels: Record<string, string> = {
    "/student": t("studentPortal"),
    "/instructor": t("instructorPortal"),
    "/admin": t("adminDashboard"),
    "/register": cta("primary"),
    "/login": t("login"),
  };
  return <Link href={href} className={className}>{labels[href]}</Link>;
}
