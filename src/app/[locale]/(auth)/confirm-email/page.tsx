"use client";

import { AccentText } from "@/components/shared/accent-text";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { confirmEmail, resendConfirmation } from "@/lib/api/endpoints/auth";
import { applyValidationErrorsToForm, isApiRequestError, isRateLimited } from "@/lib/api/errors";
import { useCooldown } from "@/components/auth/cooldown";
import { cooldownExpiry } from "@/lib/auth/rate-limit";
import { Button } from "@/components/ui/button";

export default function ConfirmEmailPage() {
  const t = useTranslations("auth");
  const cooldown = useCooldown("email-confirmation");
  const resend = useCooldown("resend");
  const [attempt, setAttempt] = useState(0);
  const resendSchema = z.object({
    email: z.string().email(t("validation.emailInvalid")),
  });
  type ResendFormValues = z.infer<typeof resendSchema>;
  const searchParams = useSearchParams();
  const userId = searchParams.get("userId");
  const token = searchParams.get("token");

  const [status, setStatus] = useState<"checking" | "success" | "error" | "limited">(
    userId && token ? "checking" : "error"
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(
    userId && token ? null : t("confirmEmailMissing")
  );
  const [resendSent, setResendSent] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResendFormValues>({
    resolver: zodResolver(resendSchema),
    defaultValues: { email: "" },
  });

  useEffect(() => {
    if (!userId || !token) return;
    let active = true;

    async function verify() {
      try {
        await confirmEmail(userId!, token!);
        if (active) setStatus("success");
      } catch (err) {
        if (active) {
          if (isRateLimited(err)) {
            setStatus("limited");
            setErrorMessage(null);
            return;
          }
          setStatus("error");
          setErrorMessage(
            isApiRequestError(err) ? err.message : t("confirmEmailMissing")
          );
        }
      }
    }

    // Skip the discarded effect during Strict Mode's mount check.
    queueMicrotask(() => { if (active) void verify(); });
    return () => {
      active = false;
    };
  }, [userId, token, t, attempt]);

  async function onResend(values: ResendFormValues) {
    if (cooldownExpiry("resend")) return;
    setResendSent(false);
    setErrorMessage(null);
    try {
      await resendConfirmation({ email: values.email.trim() });
      setResendSent(true);
    } catch (err) {
      const msg = applyValidationErrorsToForm(err, setError);
      if (msg) setErrorMessage(msg);
    }
  }

  return (
    <div className="text-start">
      <h1 className="text-2xl font-bold text-white">
        <AccentText text={t("confirmEmailTitle")} phrase={t("confirmEmailTitleAccent")} />
      </h1>

      {status === "checking" && (
        <p className="mt-4 text-sm text-eleven-silver">
          {t("confirmEmailChecking")}
        </p>
      )}

      {status === "success" && (
        <div className="mt-5 space-y-6">
          <div className="flex items-start gap-3 rounded-xl border border-eleven-mint/40 bg-eleven-mint/10 p-4 text-sm text-eleven-alabaster">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-eleven-mint"
              aria-hidden="true"
            />
            <p>{t("confirmEmailSuccess")}</p>
          </div>

          <Link
            href="/login"
            className="flex h-11 w-full items-center justify-center rounded-lg bg-eleven-mint text-sm font-bold text-eleven-obsidian transition hover:bg-eleven-mint/90"
          >
            {t("backToLogin")}
          </Link>
        </div>
      )}

      {(status === "error" || status === "limited") && (
        <div className="mt-5 space-y-6">
          {cooldown.warning}
          {errorMessage && !cooldown.blocked && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200"
            >
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-red-400"
                aria-hidden="true"
              />
              <p>{errorMessage}</p>
            </div>
          )}
          {status === "limited" && (
            <Button
              type="button"
              variant="mint"
              className="w-full"
              disabled={cooldown.blocked || isSubmitting}
              onClick={() => {
                setStatus("checking");
                setAttempt((value) => value + 1);
              }}
            >
              {cooldown.label ?? t("rateLimit.retryConfirmation")}
            </Button>
          )}

          <div className="border-t border-eleven-teal/50 pt-5">
            <h2 className="text-sm font-semibold text-white">
              {t("resendConfirmationTitle")}
            </h2>

            {resendSent && (
              <p className="mt-3 rounded-lg border border-eleven-mint/40 bg-eleven-mint/10 p-3 text-sm text-eleven-mint">
                {t("resendConfirmationSent")}
              </p>
            )}
              <form
                onSubmit={cooldown.guard(handleSubmit(onResend))}
                className="mt-3 space-y-3"
                noValidate
              >
                <div>
                  <label
                    htmlFor="resend-email"
                    className="mb-1.5 block text-sm font-medium text-eleven-alabaster"
                  >
                    {t("email")}
                  </label>
                  <input
                    id="resend-email"
                    type="email"
                    autoComplete="email"
                    {...register("email")}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "email-error" : undefined}
                    className="h-11 w-full rounded-lg border border-eleven-teal bg-eleven-obsidian px-3.5 text-sm text-white focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
                  />
                  {errors.email && (
                    <p id="email-error" role="alert" className="mt-1 text-xs text-red-400">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="mint"
                  size="lg"
                  disabled={isSubmitting || cooldown.blocked || resend.blocked}
                  className="w-full"
                >
                  {cooldown.label ?? resend.label ?? (isSubmitting ? "..." : t("resendConfirmationButton"))}
                </Button>
              </form>
          </div>

          <p className="text-center text-sm text-eleven-silver">
            <Link href="/login" className="text-eleven-mint hover:underline">
              {t("backToLogin")}
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
