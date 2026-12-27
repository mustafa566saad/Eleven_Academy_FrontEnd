"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { MailCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { resendConfirmation } from "@/lib/api/endpoints/auth";
import { isRateLimited } from "@/lib/api/errors";
import { cooldownExpiry } from "@/lib/auth/rate-limit";
import { Button } from "@/components/ui/button";
import { useCooldown } from "./cooldown";

type Props = {
  email: string;
  redirect?: string | null;
  fromLogin?: boolean;
  onBack: () => void;
};

export function PendingEmail({ email, redirect, fromLogin, onBack }: Props) {
  const t = useTranslations("auth");
  const limit = useCooldown("email-confirmation");
  const resend = useCooldown("resend");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  async function send() {
    if (cooldownExpiry("resend") || cooldownExpiry("email-confirmation")) return;
    setState("sending");
    try {
      await resendConfirmation({ email });
      setState("sent");
    } catch (error) {
      setState(isRateLimited(error) ? "idle" : "failed");
    }
  }

  return (
    <section className="space-y-5 text-start text-sm text-eleven-silver">
      <MailCheck className="size-10 text-eleven-mint" aria-hidden />
      <div role="status" className="space-y-2">
        <h1 className="text-2xl font-bold text-white">{t("confirmEmailTitle")}</h1>
        <p>{t(fromLogin ? "confirmationRequired" : "confirmationSent")}</p>
        <bdi dir="ltr" className="block break-all font-semibold text-white">{email}</bdi>
        <p>{t("checkSpam")}</p>
        {state === "sent" && <p className="text-eleven-mint">{t("resendConfirmationSent")}</p>}
      </div>
      {state === "failed" && <p role="alert" className="text-red-300">{t("resendFailed")}</p>}
      {limit.warning}
      <Button type="button" variant="mint" className="w-full" onClick={send}
        disabled={state === "sending" || limit.blocked || resend.blocked}>
        {limit.label ?? resend.label ?? (state === "sending" ? "..." : t("resendConfirmationTitle"))}
      </Button>
      <div className="flex flex-wrap justify-between gap-4 text-eleven-mint">
        <button type="button" className="hover:underline" onClick={onBack}>
          {t(fromLogin ? "backToLogin" : "correctEmail")}
        </button>
        {!fromLogin && (
          <Link className="hover:underline" href={redirect ? { pathname: "/login", query: { redirect } } : "/login"}>
            {t("backToLogin")}
          </Link>
        )}
      </div>
    </section>
  );
}
