"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { getDefaultPortalPath } from "@/lib/auth/rbac";
import { applyValidationErrorsToForm, formatApiError } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";

type LoginFormValues = {
  email: string;
  password: string;
};

export default function LoginPage() {
  const t = useTranslations("auth");
  const { login, loginWithGoogle } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const loginSchema = useMemo(
    () =>
      z.object({
        email: z.string().email(t("validation.emailInvalid")),
        password: z.string().min(6, t("validation.passwordMinLogin")),
      }),
    [t],
  );

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  function redirectAfterAuth(user: Parameters<typeof getDefaultPortalPath>[0]) {
    const redirectTo = searchParams.get("redirect");
    if (
      redirectTo &&
      redirectTo.startsWith("/") &&
      !redirectTo.startsWith("//") &&
      !redirectTo.includes("\\")
    ) {
      const stripped = redirectTo.replace(/^\/(ar|en)(?=\/|$)/, "") || "/";
      if (stripped.startsWith("/") && !stripped.startsWith("//")) {
        router.replace(stripped);
        return;
      }
    }
    router.replace(getDefaultPortalPath(user));
  }

  async function onSubmit(values: LoginFormValues) {
    setServerError(null);
    try {
      const res = await login({
        email: values.email.trim(),
        password: values.password,
      });
      redirectAfterAuth(res.user);
    } catch (err) {
      const msg = applyValidationErrorsToForm(err, setError);
      if (msg) setServerError(msg);
    }
  }

  async function handleGoogleCredential(idToken: string) {
    setServerError(null);
    try {
      const res = await loginWithGoogle({ idToken });
      redirectAfterAuth(res.user);
    } catch (err) {
      setServerError(formatApiError(err));
    }
  }

  return (
    <div className="text-start">
      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label={t("loginTitle")}
        className="mb-8 grid grid-cols-2 rounded-xl border border-eleven-teal/55 bg-[#11181d] p-1"
      >
        <span
          role="tab"
          aria-selected="true"
          className="rounded-lg bg-eleven-mint px-3 py-2 text-center text-sm font-bold text-eleven-obsidian"
        >
          {t("tabLogin")}
        </span>
        <Link
          href="/register"
          role="tab"
          aria-selected="false"
          className="rounded-lg px-3 py-2 text-center text-sm font-medium text-eleven-silver transition hover:text-white"
        >
          {t("tabRegister")}
        </Link>
      </div>

      <div className="mb-7">
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          {t("loginTitle")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-eleven-silver">
          {t("loginSubtitle")}
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {serverError}
        </div>
      )}

      {/* One-Click Google Sign-In */}
      <GoogleAuthButton
        mode="signin"
        onCredential={handleGoogleCredential}
        onError={(msg) => setServerError(msg)}
        disabled={isSubmitting}
      />

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-eleven-teal/40" aria-hidden="true" />
        <span className="text-xs font-medium text-eleven-silver/75">
          {t("orWithEmail")}
        </span>
        <span className="h-px flex-1 bg-eleven-teal/40" aria-hidden="true" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-sm font-medium text-eleven-alabaster"
          >
            {t("email")}
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-eleven-silver/70"
              aria-hidden="true"
            />
            <input
              id="email"
              type="email"
              dir="ltr"
              autoComplete="email"
              placeholder={t("emailPlaceholder")}
              {...register("email")}
              className="h-12 w-full rounded-xl border border-eleven-teal/70 bg-[#11181d] pe-4 ps-10 text-sm text-white placeholder:text-eleven-silver/45 transition focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
            />
          </div>
          {errors.email && (
            <p className="mt-1.5 text-xs text-red-400">
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label
              htmlFor="password"
              className="block text-sm font-medium text-eleven-alabaster"
            >
              {t("password")}
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-eleven-mint transition hover:underline"
            >
              {t("forgotPassword")}
            </Link>
          </div>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-eleven-silver/70"
              aria-hidden="true"
            />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder={t("passwordPlaceholder")}
              {...register("password")}
              className="h-12 w-full rounded-xl border border-eleven-teal/70 bg-[#11181d] pe-11 ps-10 text-sm text-white placeholder:text-eleven-silver/45 transition focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? t("hidePassword") : t("showPassword")
              }
              className="absolute end-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-eleven-silver/75 transition hover:text-eleven-mint focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-eleven-mint"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1.5 text-xs text-red-400">
              {errors.password.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="mint"
          size="lg"
          disabled={isSubmitting}
          className="h-12 w-full rounded-xl text-base font-bold"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            t("submitLogin")
          )}
        </Button>
      </form>

      <p className="mt-7 border-t border-eleven-teal/25 pt-6 text-center text-sm text-eleven-silver">
        {t("noAccount")}{" "}
        <Link
          href="/register"
          className="font-semibold text-eleven-mint hover:underline"
        >
          {t("registerTitle")}
        </Link>
      </p>
    </div>
  );
}
