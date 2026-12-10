"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { getDefaultPortalPath } from "@/lib/auth/rbac";
import { applyValidationErrorsToForm } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";

const registerSchema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(8),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const t = useTranslations("auth");
  const { register: registerAccount } = useAuth();
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      password: "",
    },
  });

  async function onSubmit(values: RegisterFormValues) {
    setServerError(null);
    try {
      const res = await registerAccount({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        phone: values.phone?.trim() || null,
        password: values.password,
      });
      router.replace(getDefaultPortalPath(res.user));
    } catch (err) {
      const msg = applyValidationErrorsToForm(err, setError);
      if (msg) setServerError(msg);
    }
  }

  return (
    <div className="text-start">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">{t("registerTitle")}</h1>
        <p className="mt-1 text-sm text-eleven-silver">
          {t("registerSubtitle")}
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="firstName"
              className="mb-1.5 block text-sm font-medium text-eleven-alabaster"
            >
              {t("firstName")}
            </label>
            <input
              id="firstName"
              type="text"
              autoComplete="given-name"
              {...register("firstName")}
              className="h-11 w-full rounded-lg border border-eleven-teal bg-eleven-obsidian px-3.5 text-sm text-white focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
            />
            {errors.firstName && (
              <p className="mt-1 text-xs text-red-400">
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
              {...register("lastName")}
              className="h-11 w-full rounded-lg border border-eleven-teal bg-eleven-obsidian px-3.5 text-sm text-white focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
            />
            {errors.lastName && (
              <p className="mt-1 text-xs text-red-400">
                {errors.lastName.message}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-sm font-medium text-eleven-alabaster"
          >
            {t("email")}
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            {...register("email")}
            className="h-11 w-full rounded-lg border border-eleven-teal bg-eleven-obsidian px-3.5 text-sm text-white focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
          />
          {errors.email && (
            <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="phone"
            className="mb-1.5 block text-sm font-medium text-eleven-alabaster"
          >
            {t("phone")}
          </label>
          <input
            id="phone"
            type="tel"
            dir="ltr"
            autoComplete="tel"
            {...register("phone")}
            className="h-11 w-full rounded-lg border border-eleven-teal bg-eleven-obsidian px-3.5 text-sm text-white focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
          />
          {errors.phone && (
            <p className="mt-1 text-xs text-red-400">{errors.phone.message}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block text-sm font-medium text-eleven-alabaster"
          >
            {t("password")}
          </label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            {...register("password")}
            className="h-11 w-full rounded-lg border border-eleven-teal bg-eleven-obsidian px-3.5 text-sm text-white focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
          />
          {errors.password && (
            <p className="mt-1 text-xs text-red-400">
              {errors.password.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="mint"
          size="lg"
          disabled={isSubmitting}
          className="w-full"
        >
          {isSubmitting ? "..." : t("submitRegister")}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-eleven-silver">
        {t("hasAccount")}{" "}
        <Link
          href="/login"
          className="font-semibold text-eleven-mint hover:underline"
        >
          {t("loginTitle")}
        </Link>
      </p>
    </div>
  );
}
