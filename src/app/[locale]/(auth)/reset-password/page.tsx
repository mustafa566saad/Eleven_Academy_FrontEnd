"use client";

import { AccentText } from "@/components/shared/accent-text";
import { useCooldown } from "@/components/auth/cooldown";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { CheckCircle2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { resetPassword } from "@/lib/api/endpoints/auth";
import { applyValidationErrorsToForm } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";

export default function ResetPasswordPage() {
  const t = useTranslations("auth");
  const cooldown = useCooldown("auth-general");
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";
  const initialToken = searchParams.get("token") ?? "";

  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const resetSchema = z
    .object({
      email: z.string().email(t("validation.emailInvalid")),
      token: z.string().trim().min(1, t("resetHelp")),
      newPassword: z.string().min(8, t("validation.passwordMinRegister")),
      confirmPassword: z.string().min(8, t("validation.passwordMinRegister")),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: t("passwordMismatch"),
      path: ["confirmPassword"],
    });

  type ResetFormValues = z.infer<typeof resetSchema>;

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetFormValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: {
      email: initialEmail,
      token: initialToken,
      newPassword: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: ResetFormValues) {
    setServerError(null);
    try {
      await resetPassword({
        email: values.email.trim(),
        token: values.token.trim(),
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });
      setDone(true);
    } catch (err) {
      const hidden: string[] = [];
      if (initialEmail) hidden.push("email");
      if (initialToken) hidden.push("token");
      const msg = applyValidationErrorsToForm(err, setError, hidden);
      if (msg) setServerError(msg);
    }
  }

  return (
    <div className="text-start">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">
          <AccentText text={t("resetPasswordTitle")} phrase={t("resetPasswordTitleAccent")} />
        </h1>
        <p className="mt-1 text-sm text-eleven-silver">
          {t("resetPasswordSubtitle")}
        </p>
      </div>

      {done ? (
        <div className="space-y-6">
          <div className="flex items-start gap-3 rounded-xl border border-eleven-mint/40 bg-eleven-mint/10 p-4 text-sm text-eleven-alabaster">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-eleven-mint"
              aria-hidden="true"
            />
            <p>{t("resetPasswordSuccess")}</p>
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
            {!initialEmail && (
              <div>
                <label
                  htmlFor="reset-email"
                  className="mb-1.5 block text-sm font-medium text-eleven-alabaster"
                >
                  {t("email")}
                </label>
                <input
                  id="reset-email"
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
            )}

            {!initialToken && (
              <div>
                <label
                  htmlFor="reset-token"
                  className="mb-1.5 block text-sm font-medium text-eleven-alabaster"
                >
                  {t("resetCode")}
                </label>
                <input
                  id="reset-token"
                  type="text"
                  {...register("token")}
                  aria-invalid={Boolean(errors.token)}
                  aria-describedby={errors.token ? "token-error" : "reset-help"}
                  className="h-11 w-full rounded-lg border border-eleven-teal bg-eleven-obsidian px-3.5 text-sm font-mono text-white focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
                />
                <p id="reset-help" className="mt-2 text-sm text-eleven-silver">
                  {t("resetHelp")}{" "}
                  <Link href="/forgot-password" className="text-eleven-mint hover:underline">
                    {t("resetLink")}
                  </Link>
                </p>
                {errors.token && (
                  <p id="token-error" role="alert" className="mt-1 text-xs text-red-400">
                    {errors.token.message}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="newPassword"
                className="mb-1.5 block text-sm font-medium text-eleven-alabaster"
              >
                {t("newPassword")}
              </label>
              <input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                {...register("newPassword")}
                aria-invalid={Boolean(errors.newPassword)}
                aria-describedby={errors.newPassword ? "newPassword-error" : undefined}
                className="h-11 w-full rounded-lg border border-eleven-teal bg-eleven-obsidian px-3.5 text-sm text-white focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
              />
              {errors.newPassword && (
                <p id="newPassword-error" role="alert" className="mt-1 text-xs text-red-400">
                  {errors.newPassword.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-1.5 block text-sm font-medium text-eleven-alabaster"
              >
                {t("confirmPassword")}
              </label>
              <input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                {...register("confirmPassword")}
                aria-invalid={Boolean(errors.confirmPassword)}
                aria-describedby={errors.confirmPassword ? "confirmPassword-error" : undefined}
                className="h-11 w-full rounded-lg border border-eleven-teal bg-eleven-obsidian px-3.5 text-sm text-white focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
              />
              {errors.confirmPassword && (
                <p id="confirmPassword-error" role="alert" className="mt-1 text-xs text-red-400">
                  {errors.confirmPassword.message}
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
              {cooldown.label ?? (isSubmitting ? "..." : t("resetPasswordButton"))}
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
