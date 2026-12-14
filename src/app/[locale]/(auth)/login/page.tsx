"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, useRouter } from "@/i18n/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { getDefaultPortalPath } from "@/lib/auth/rbac";
import { applyValidationErrorsToForm } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const t = useTranslations("auth");
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginFormValues) {
    setServerError(null);
    try {
      const res = await login(values);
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
      router.replace(getDefaultPortalPath(res.user));
    } catch (err) {
      const msg = applyValidationErrorsToForm(err, setError);
      if (msg) setServerError(msg);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">{t("loginTitle")}</h1>
        <p className="mt-1 text-sm text-eleven-silver">{t("loginSubtitle")}</p>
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
            className="w-full rounded-lg border border-eleven-teal bg-eleven-obsidian px-3.5 py-2.5 text-sm text-white placeholder:text-eleven-silver/50 focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
          />
          {errors.email && (
            <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="password"
              className="block text-sm font-medium text-eleven-alabaster"
            >
              {t("password")}
            </label>
            <Link
              href="/forgot-password"
              className="text-xs text-eleven-mint hover:underline"
            >
              {t("forgotPassword")}
            </Link>
          </div>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            {...register("password")}
            className="w-full rounded-lg border border-eleven-teal bg-eleven-obsidian px-3.5 py-2.5 text-sm text-white placeholder:text-eleven-silver/50 focus:border-eleven-mint focus:outline-none focus:ring-1 focus:ring-eleven-mint"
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
          {isSubmitting ? "..." : t("submitLogin")}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-eleven-silver">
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
