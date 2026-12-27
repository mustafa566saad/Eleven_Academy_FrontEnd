"use client";

import { AccentText } from "@/components/shared/accent-text";
import { useCooldown } from "@/components/auth/cooldown";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { m } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  User,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { isRtlLocale, type AppLocale } from "@/i18n/routing";
import { useAuth } from "@/lib/auth/auth-context";
import { PendingEmail } from "@/components/auth/pending-email";
import { startResendCooldown } from "@/lib/auth/rate-limit";
import { applyValidationErrorsToForm, isApiRequestError } from "@/lib/api/errors";
import { AuthModeTabs } from "@/components/auth/auth-mode-tabs";

const EXPO_EASE = [0.22, 1, 0.36, 1] as const;

type RegisterFormValues = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  password: string;
};

export default function RegisterPage() {
  return <Suspense><RegisterForm /></Suspense>;
}

function RegisterForm() {
  const returnPath = useSearchParams().get("redirect");
  const enrollment = returnPath?.startsWith("/enroll?") ? returnPath : null;
  const t = useTranslations("auth");
  const cooldown = useCooldown("auth-general");
  const locale = useLocale() as AppLocale;
  const rtl = isRtlLocale(locale);
  const ArrowIcon = rtl ? ArrowLeft : ArrowRight;

  const { register: registerAccount } = useAuth();
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const registerSchema = useMemo(() => {
    const name = (minimumMessage: string) =>
      z.string().trim().min(2, minimumMessage)
        .regex(/^[\p{L}\p{M} .’'-]+$/u, t("nameInvalid"))
        .regex(/\p{L}/u, t("nameInvalid"));

    return z.object({
      firstName: name(t("validation.firstNameMin")),
      lastName: name(t("validation.lastNameMin")),
      email: z.string().trim().email(t("validation.emailInvalid")),
      phone: z.string().trim().min(1, t("phoneRequired")).max(50, t("phoneInvalid"))
        .transform((value) => value
          .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
          .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))))
        .refine((value) => {
          return /^\+?[\d ()-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ""));
        }, t("phoneInvalid")),
      address: z.string().trim().min(1, t("addressRequired")).max(300, t("addressTooLong")),
      password: z.string().min(8, t("validation.passwordMinRegister")),
    });
  }, [t]);

  const {
    register,
    handleSubmit,
    resetField,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      address: "",
      password: "",
    },
  });

  async function onSubmit(values: RegisterFormValues) {
    setServerError(null);
    try {
      await registerAccount({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        phone: values.phone,
        address: values.address,
        password: values.password,
      });
      resetField("password");
      setShowPassword(false);
      startResendCooldown();
      setPendingEmail(values.email);
    } catch (err) {
      if (isApiRequestError(err) && err.status === 409) {
        setError("email", { type: "duplicate", message: t("emailAlreadyExists") }, { shouldFocus: true });
        return;
      }
      const msg = applyValidationErrorsToForm(err, setError);
      if (msg) setServerError(msg);
    }
  }

  if (pendingEmail) {
    return <PendingEmail email={pendingEmail} redirect={enrollment} onBack={() => setPendingEmail(null)} />;
  }

  return (
    <div className="text-start">
      <AuthModeTabs active="register" returnTo={enrollment} />

      <m.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EXPO_EASE }}
        className="mb-6"
      >
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[1.75rem]">
          <AccentText text={t("registerTitle")} phrase={t("registerTitleAccent")} />
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-eleven-silver">
          {t("registerSubtitle")}
        </p>
      </m.div>

      {cooldown.warning}
      {serverError && !cooldown.blocked && (
        <m.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          role="alert"
          className="mb-5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {serverError}
        </m.div>
      )}

      {/* Google Sign-Up UI hidden; GoogleAuthButton & useAuth().loginWithGoogle remain available to re-enable later */}
      <form onSubmit={cooldown.guard(handleSubmit(onSubmit))} className="space-y-4" noValidate>
        <m.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1, ease: EXPO_EASE }}
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2"
        >
          <div>
            <label
              htmlFor="firstName"
              className="mb-1.5 block text-sm font-medium text-eleven-alabaster"
            >
              {t("firstName")}
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-eleven-silver/70"
                aria-hidden="true"
              />
              <input
                id="firstName"
                type="text"
                autoComplete="given-name"
                placeholder={t("firstNamePlaceholder")}
                {...register("firstName")}
                aria-invalid={Boolean(errors.firstName)}
                aria-describedby={errors.firstName ? "firstName-error" : undefined}
                className="h-11 w-full rounded-xl border border-eleven-teal/70 bg-eleven-obsidian/90 pe-3.5 ps-10 text-sm text-white placeholder:text-eleven-silver/45 transition focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
              />
            </div>
            {errors.firstName && (
              <p id="firstName-error" role="alert" className="mt-1 text-xs text-red-400">
                {errors.firstName.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="lastName"
              className="mb-1.5 block text-sm font-medium text-eleven-alabaster"
            >
              {t("lastName")}
            </label>
            <input
              id="lastName"
              type="text"
              autoComplete="family-name"
              placeholder={t("lastNamePlaceholder")}
              {...register("lastName")}
              aria-invalid={Boolean(errors.lastName)}
              aria-describedby={errors.lastName ? "lastName-error" : undefined}
              className="h-11 w-full rounded-xl border border-eleven-teal/70 bg-eleven-obsidian/90 px-4 text-sm text-white placeholder:text-eleven-silver/45 transition focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
            />
            {errors.lastName && (
              <p id="lastName-error" role="alert" className="mt-1 text-xs text-red-400">
                {errors.lastName.message}
              </p>
            )}
          </div>
        </m.div>

        <m.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15, ease: EXPO_EASE }}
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
              className="h-11 w-full rounded-xl border border-eleven-teal/70 bg-eleven-obsidian/90 pe-4 ps-10 text-sm text-white placeholder:text-eleven-silver/45 transition focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
            />
          </div>
          {errors.email && (
            <p id="email-error" role="alert" className="mt-1 text-xs text-red-400">{errors.email.message}</p>
          )}
        </m.div>

        <m.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2, ease: EXPO_EASE }}
        >
          <label
            htmlFor="phone"
            className="mb-1.5 block text-sm font-medium text-eleven-alabaster"
          >
            {t("phone")} <span aria-hidden="true">*</span>
          </label>
          <div className="relative">
            <Phone
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-eleven-silver/70"
              aria-hidden="true"
            />
            <input
              id="phone"
              type="tel"
              required
              maxLength={50}
              dir="ltr"
              autoComplete="tel"
              placeholder={t("phonePlaceholder")}
              {...register("phone")}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "phone-error" : undefined}
              className="h-11 w-full rounded-xl border border-eleven-teal/70 bg-eleven-obsidian/90 pe-4 ps-10 text-sm text-white placeholder:text-eleven-silver/45 transition focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
            />
          </div>
          {errors.phone && (
            <p id="phone-error" role="alert" className="mt-1 text-xs text-red-400">{errors.phone.message}</p>
          )}
        </m.div>

        <div>
          <label htmlFor="address" className="mb-1.5 block text-sm font-medium text-eleven-alabaster">
            {t("address")} <span aria-hidden="true">*</span>
          </label>
          <div className="relative">
            <MapPin
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-eleven-silver/70"
              aria-hidden="true"
            />
            <input
              id="address"
              type="text"
              required
              maxLength={300}
              autoComplete="street-address"
              placeholder={t("addressPlaceholder")}
              {...register("address")}
              aria-invalid={Boolean(errors.address)}
              aria-describedby={errors.address ? "address-error" : undefined}
              className="h-11 w-full rounded-xl border border-eleven-teal/70 bg-eleven-obsidian/90 pe-4 ps-10 text-sm text-white placeholder:text-eleven-silver/45 transition focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
            />
          </div>
          {errors.address && (
            <p id="address-error" role="alert" className="mt-1 text-xs text-red-400">{errors.address.message}</p>
          )}
        </div>

        <m.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25, ease: EXPO_EASE }}
        >
          <label
            htmlFor="password"
            className="mb-1.5 block text-sm font-medium text-eleven-alabaster"
          >
            {t("password")}
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-eleven-silver/70"
              aria-hidden="true"
            />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder={t("passwordPlaceholder")}
              {...register("password")}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : "password-hint"}
              className="h-11 w-full rounded-xl border border-eleven-teal/70 bg-eleven-obsidian/90 pe-11 ps-10 text-sm text-white placeholder:text-eleven-silver/45 transition focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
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
          {errors.password ? (
            <p id="password-error" role="alert" className="mt-1 text-xs text-red-400">
              {errors.password.message}
            </p>
          ) : (
            <p id="password-hint" className="mt-1 text-xs text-eleven-silver/75">
              {t("passwordHint")}
            </p>
          )}
        </m.div>

        <m.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3, ease: EXPO_EASE }}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="pt-1"
        >
          <button
            type="submit"
            disabled={isSubmitting || cooldown.blocked}
            className="group relative inline-flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-eleven-mint px-6 text-base font-bold text-eleven-obsidian shadow-[0_8px_28px_rgba(0,254,162,0.22)] transition hover:bg-eleven-mint/95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-mint focus-visible:ring-offset-2 focus-visible:ring-offset-eleven-obsidian disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="shimmer-sweep pointer-events-none absolute inset-0" />
            {cooldown.label ?? (isSubmitting ? (
              <Loader2
                className="relative z-10 h-4 w-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <>
                <span className="relative z-10">{t("submitRegister")}</span>
                <ArrowIcon
                  className="relative z-10 h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1 rtl:group-hover:-translate-x-1"
                  aria-hidden="true"
                />
              </>
            ))}
          </button>
        </m.div>
      </form>

      <p className="mt-6 border-t border-eleven-teal/25 pt-5 text-center text-sm text-eleven-silver">
        {t("hasAccount")}{" "}
        <Link
          href={enrollment ? { pathname: "/login", query: { redirect: enrollment } } : "/login"}
          className="font-semibold text-eleven-mint hover:underline"
        >
          {t("loginTitle")}
        </Link>
      </p>
    </div>
  );
}
