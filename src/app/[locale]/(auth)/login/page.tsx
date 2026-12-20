"use client";

import { AccentText } from "@/components/shared/accent-text";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { m } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { isRtlLocale, type AppLocale } from "@/i18n/routing";
import { useAuth } from "@/lib/auth/auth-context";
import { getDefaultPortalPath } from "@/lib/auth/rbac";
import { applyValidationErrorsToForm, formatApiError } from "@/lib/api/errors";
import { AuthModeTabs } from "@/components/auth/auth-mode-tabs";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";

const EXPO_EASE = [0.22, 1, 0.36, 1] as const;

type LoginFormValues = {
  email: string;
  password: string;
};

export default function LoginPage() {
  const t = useTranslations("auth");
  const locale = useLocale() as AppLocale;
  const rtl = isRtlLocale(locale);
  const ArrowIcon = rtl ? ArrowLeft : ArrowRight;

  const { login, loginWithGoogle } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect");
  const enrollment = redirect?.startsWith("/enroll?") ? redirect : null;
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
      <AuthModeTabs active="login" returnTo={enrollment} />

      <m.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EXPO_EASE }}
        className="mb-6"
      >
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[1.75rem]">
          <AccentText text={t("loginTitle")} phrase={t("loginTitleAccent")} />
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-eleven-silver">
          {t("loginSubtitle")}
        </p>
      </m.div>

      {serverError && (
        <m.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          role="alert"
          className="mb-5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {serverError}
        </m.div>
      )}

      {/* Prominent One-Click Google Sign-In */}
      <m.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.06, ease: EXPO_EASE }}
      >
        <GoogleAuthButton
          mode="signin"
          onCredential={handleGoogleCredential}
          onError={(msg) => setServerError(msg)}
          disabled={isSubmitting}
        />
      </m.div>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-eleven-teal/40" aria-hidden="true" />
        <span className="text-xs font-medium text-eleven-silver/75">
          {t("orWithEmail")}
        </span>
        <span className="h-px flex-1 bg-eleven-teal/40" aria-hidden="true" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <m.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.12, ease: EXPO_EASE }}
        >
          <label
            htmlFor="email"
            className="mb-1.5 block text-sm font-medium text-eleven-alabaster"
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
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "email-error" : undefined}
              className="h-12 w-full rounded-xl border border-eleven-teal/70 bg-eleven-obsidian/90 pe-4 ps-10 text-sm text-white placeholder:text-eleven-silver/45 transition focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
            />
          </div>
          {errors.email && (
            <p id="email-error" role="alert" className="mt-1.5 text-xs text-red-400">
              {errors.email.message}
            </p>
          )}
        </m.div>

        <m.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.18, ease: EXPO_EASE }}
        >
          <div className="mb-1.5 flex items-center justify-between gap-2">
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
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
              className="h-12 w-full rounded-xl border border-eleven-teal/70 bg-eleven-obsidian/90 pe-11 ps-10 text-sm text-white placeholder:text-eleven-silver/45 transition focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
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
            <p id="password-error" role="alert" className="mt-1.5 text-xs text-red-400">
              {errors.password.message}
            </p>
          )}
        </m.div>

        <m.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.24, ease: EXPO_EASE }}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="pt-1"
        >
          <button
            type="submit"
            disabled={isSubmitting}
            className="group relative inline-flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-eleven-mint px-6 text-base font-bold text-eleven-obsidian shadow-[0_8px_28px_rgba(0,254,162,0.22)] transition hover:bg-eleven-mint/95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-mint focus-visible:ring-offset-2 focus-visible:ring-offset-eleven-obsidian disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="shimmer-sweep pointer-events-none absolute inset-0" />
            {isSubmitting ? (
              <Loader2
                className="relative z-10 h-4 w-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <>
                <span className="relative z-10">{t("submitLogin")}</span>
                <ArrowIcon
                  className="relative z-10 h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1 rtl:group-hover:-translate-x-1"
                  aria-hidden="true"
                />
              </>
            )}
          </button>
        </m.div>
      </form>

      <p className="mt-6 border-t border-eleven-teal/25 pt-5 text-center text-sm text-eleven-silver">
        {t("noAccount")}{" "}
        <Link
          href={enrollment ? { pathname: "/register", query: { redirect: enrollment } } : "/register"}
          className="font-semibold text-eleven-mint hover:underline"
        >
          {t("registerTitle")}
        </Link>
      </p>
    </div>
  );
}
