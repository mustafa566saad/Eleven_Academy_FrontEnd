"use client";

import Calculator from "@/components/admissions/calculator";
import { Link } from "@/i18n/navigation";
import { useLabels, button } from "@/components/admissions/ui";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  createAdminPricingPlan,
  listAdminCourses,
  listAdminPricingPlans,
} from "@/lib/api/endpoints/admin";
import { formatApiError } from "@/lib/api/errors";
import { formatEGP } from "@/lib/format/currency";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS } from "@/lib/auth/rbac";
import { PricingPlanType } from "@/types/enums";
import { PermissionGate } from "@/components/shared/permission-gate";
import { Button } from "@/components/ui/button";

export default function AdminPricingPage() {
  const { t: labels } = useLabels();
  const t = useTranslations("admin.catalog");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();
  const canReadPricing = hasPermission(PERMISSIONS.PRICING_READ);
  const canReadCourses = hasPermission(PERMISSIONS.COURSES_READ);

  // Create Pricing Plan state
  const [planCourseId, setPlanCourseId] = useState("");
  const [planName, setPlanName] = useState("");
  const [planType, setPlanType] = useState<PricingPlanType>(
    PricingPlanType.Full,
  );
  const [planPrice, setPlanPrice] = useState("");
  const [planDiscountedPrice, setPlanDiscountedPrice] = useState("");
  const [planInstallmentsCount, setPlanInstallmentsCount] = useState("3");
  const [planDueDay, setPlanDueDay] = useState("1");

  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const plansQuery = useQuery({
    queryKey: ["admin", "pricing-plans"],
    queryFn: () => listAdminPricingPlans(1, 50),
    enabled: canReadPricing,
  });

  const coursesQuery = useQuery({
    queryKey: ["admin", "courses", "pricing-lookup"],
    queryFn: () => listAdminCourses(1, 50),
    enabled: canReadCourses,
  });

  const createPlanMutation = useMutation({
    mutationFn: () => {
      const priceNum = Number(planPrice);
      const discNum = planDiscountedPrice.trim()
        ? Number(planDiscountedPrice)
        : null;
      const isInstallment = planType === PricingPlanType.Monthly;
      const countNum = isInstallment ? Number(planInstallmentsCount) || 2 : 1;
      const dueDayNum = isInstallment ? Number(planDueDay) || 1 : null;
      return createAdminPricingPlan({
        courseId: planCourseId,
        name: planName.trim(),
        type: planType,
        price: priceNum,
        discountedPrice: discNum,
        installmentsCount: isInstallment ? countNum : null,
        installmentAmount: isInstallment
          ? Math.round(((discNum ?? priceNum) / countNum) * 100) / 100
          : null,
        dueDayOfMonth: dueDayNum,
        isActive: true,
      });
    },
    onSuccess: () => {
      setPlanName("");
      setPlanPrice("");
      setPlanDiscountedPrice("");
      setErrorBanner(null);
      void queryClient.invalidateQueries({
        queryKey: ["admin", "pricing-plans"],
      });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  function handleCreatePlan(e: FormEvent) {
    e.preventDefault();
    const priceNum = Number(planPrice);
    if (
      !planCourseId ||
      !planName.trim() ||
      !Number.isFinite(priceNum) ||
      priceNum <= 0
    ) {
      setErrorBanner("Select a course, plan name, and price greater than 0.");
      return;
    }
    if (
      planDiscountedPrice.trim() &&
      (Number(planDiscountedPrice) < 0 ||
        Number(planDiscountedPrice) > priceNum)
    ) {
      setErrorBanner("Discounted price must be between 0 and the base price.");
      return;
    }
    setErrorBanner(null);
    createPlanMutation.mutate();
  }

  return (
    <div className="space-y-6 text-start">
      <h1 className="text-2xl font-bold text-foreground">
        {t("pricingTitle")}
      </h1>

      {errorBanner && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {errorBanner}
        </div>
      )}

      {canReadPricing && (
        <>
          <Link className={button} href="/admin/promotions">
            {labels("promotions")}
          </Link>
          <Calculator />
        </>
      )}
      {/* Pricing Plans CRUD */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-5">
        <PermissionGate permission={PERMISSIONS.PRICING_WRITE}>
          <h2 className="text-base font-bold text-foreground">
            {t("createPlan")}
          </h2>
          <form
            onSubmit={handleCreatePlan}
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            <select
              required
              value={planCourseId}
              onChange={(e) => setPlanCourseId(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="">Select course...</option>
              {(coursesQuery.data?.items ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.translations?.find((tr) => tr.languageCode === "ar")
                    ?.title || c.slug}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Plan name"
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            />
            <select
              value={planType}
              onChange={(e) =>
                setPlanType(Number(e.target.value) as PricingPlanType)
              }
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value={PricingPlanType.Full}>Full Payment</option>
              <option value={PricingPlanType.Monthly}>Installment</option>
            </select>
            <input
              type="number"
              min="1"
              step="0.01"
              required
              placeholder="Price (EGP)"
              value={planPrice}
              onChange={(e) => setPlanPrice(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm tabular-nums"
            />
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Discounted price (optional)"
              value={planDiscountedPrice}
              onChange={(e) => setPlanDiscountedPrice(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm tabular-nums"
            />
            {planType === PricingPlanType.Monthly && (
              <div className="flex gap-2">
                <input
                  type="number"
                  min={2}
                  max={24}
                  placeholder="Count"
                  value={planInstallmentsCount}
                  onChange={(e) => setPlanInstallmentsCount(e.target.value)}
                  className="h-10 w-1/2 rounded-lg border border-input bg-background px-3 text-sm tabular-nums"
                />
                <input
                  type="number"
                  min={1}
                  max={28}
                  placeholder="Due day"
                  value={planDueDay}
                  onChange={(e) => setPlanDueDay(e.target.value)}
                  className="h-10 w-1/2 rounded-lg border border-input bg-background px-3 text-sm tabular-nums"
                />
              </div>
            )}
            <div className="sm:col-span-3 flex justify-end">
              <Button
                type="submit"
                variant="primary"
                disabled={createPlanMutation.isPending}
              >
                {createPlanMutation.isPending
                  ? tCommon("loading")
                  : tCommon("save")}
              </Button>
            </div>
          </form>
        </PermissionGate>

        <div className="divide-y divide-border pt-2 text-sm">
          {(plansQuery.data?.items ?? []).map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
            >
              <div>
                <span className="font-semibold text-foreground">{p.name}</span>{" "}
                <span className="rounded bg-muted px-1.5 py-0.5 text-[11px]">
                  {p.type === PricingPlanType.Monthly
                    ? `${p.installmentsCount}x`
                    : "Full"}
                </span>
              </div>
              <span className="font-mono font-bold text-eleven-emerald tabular-nums">
                {formatEGP(p.discountedPrice ?? p.price, locale)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
