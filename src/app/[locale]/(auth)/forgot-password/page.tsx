"use client";

import { AccentText } from "@/components/shared/accent-text";
import { useCooldown } from "@/components/auth/cooldown";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { CheckCircle2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { forgotPassword } from "@/lib/api/endpoints/auth";
import { applyValidationErrorsToForm } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";

export default function ForgotPasswordPage() {
  const t = useTranslations("auth");
  const cooldown = useCooldown("forgot-password");
  const forgotSchema = z.object({
    email: z.string().email(t("validation.emailInvalid")),
  });
  type ForgotFormValues = z.infer<typeof forgotSchema>;
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotFormValues) {
    setServerError(null);
    try {
      await forgotPassword({ email: values.email.trim() });
      setSent(true);
    } catch (err) {
      const msg = applyValidationErrorsToForm(err, setError);
      if (msg) setServerError(msg);
    }
  }

  return (
    <div className="text-start">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">
          <AccentText text={t("forgotPasswordTitle")} phrase={t("forgotPasswordTitleAccent")} />
        </h1>
        <p className="mt-1 text-sm text-eleven-silver">
          {t("forgotPasswordSubtitle")}
        </p>
      </div>

      {sent ? (
        <div className="space-y-6">
          <div className="flex items-start gap-3 rounded-xl border border-eleven-mint/40 bg-eleven-mint/10 p-4 text-sm text-eleven-alabaster">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-eleven-mint"
              aria-hidden="true"
            />
            <p>{t("forgotPasswordSent")}</p>
          </div>
          <Link
            href="/login"
            className="flex h-11 w-full items-center justify-center rounded-lg bg-eleven-mint text-sm font-bold text-eleven-obsidian"
          >
            {t("backToLogin")}
          </Link>
        </div>
      ) : (
        <>
          {cooldown.warning}
          {serverError && !cooldown.blocked && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
            >
              {serverError}
            </div>
          )}

          <form
            onSubmit={cooldown.guard(handleSubmit(onSubmit))}
            className="space-y-4"
            noValidate
          >
            <div>
              <label
                htmlFor="forgot-email"
                className="mb-1.5 block text-sm font-medium text-eleven-alabaster"
              >
                {t("email")}
              </label>
              <input
                id="forgot-email"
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
              disabled={isSubmitting || cooldown.blocked}
              className="w-full"
            >
              {cooldown.label ?? (isSubmitting ? "..." : t("forgotPasswordButton"))}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-eleven-silver">
            <Link href="/login" className="text-eleven-mint hover:underline">
              {t("backToLogin")}
            </Link>
          </p>
        </>
      )}
    </div>
  );
}
