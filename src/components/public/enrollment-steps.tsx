"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth/auth-context";
import { Link } from "@/i18n/navigation";
import { CourseText } from "./course-text";
import { PortalLink } from "./portal-link";

interface EnrollmentProps {
  selection: string;
  returnPath: string;
  phone?: string;
  email?: string;
}

export function EnrollmentSteps({ selection, returnPath, phone, email }: EnrollmentProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const t = useTranslations("public.enrollment");
  const common = useTranslations("common");
  const auth = useTranslations("auth");
  const [feedback, setFeedback] = useState("");
  const message = t("message", { selection });
  const number = phone?.replace(/[ ()-]/g, "");
  const query = new URLSearchParams({ redirect: returnPath }).toString();
  const primary = "inline-flex min-h-11 items-center justify-center rounded-lg bg-eleven-mint px-5 py-2 font-bold text-eleven-obsidian hover:bg-eleven-mint/90";
  const secondary = "inline-flex min-h-11 flex-wrap items-center gap-2 text-eleven-mint hover:underline";

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message);
      setFeedback(t("copied"));
    } catch {
      setFeedback(t("manualCopy"));
    }
  }

  if (isLoading) return <p role="status" className="mt-6">{common("loading")}</p>;
  return (
    <div className="mt-6 space-y-5 leading-relaxed text-eleven-silver">
      <p>{t("approval")}</p>
      {!isAuthenticated ? (
        <>
          <p>{t("account")}</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link className={primary} href={`/register?${query}`}>{auth("tabRegister")}</Link>
            <Link className={secondary} href={`/login?${query}`}>{auth("tabLogin")}</Link>
          </div>
        </>
      ) : (
        <>
          <p>{t("instructions")}</p>
          <div className="rounded-xl border border-eleven-teal bg-card p-5">
            <p className="select-all wrap-anywhere text-white"><CourseText text={message} /></p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              {number && /^\+?\d{7,15}$/.test(number) && (
                <a className={secondary} href={`tel:${number}`}>{t("call")} <bdi dir="ltr">{phone}</bdi></a>
              )}
              {email && /^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(email) && (
                <a className={secondary} href={`mailto:${email}?body=${encodeURIComponent(message)}`}>{t("email")}</a>
              )}
              <button type="button" className={primary} onClick={copyMessage}>{t("copy")}</button>
            </div>
            <p role="status" className="text-sm">{feedback}</p>
          </div>
          <PortalLink className={secondary} />
        </>
      )}
    </div>
  );
}
