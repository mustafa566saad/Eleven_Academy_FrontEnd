"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Calculator } from "lucide-react";
import {
  calculatePricePreview,
  createAdminDiscount,
  createAdminPricingPlan,
  listAdminCourses,
  listAdminDiscounts,
  listAdminPricingPlans,
} from "@/lib/api/endpoints/admin";
import { formatApiError } from "@/lib/api/errors";
import { formatEGP } from "@/lib/format/currency";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS } from "@/lib/auth/rbac";
import {
  DiscountScope,
  DiscountType,
  PricingPlanType,
  StackingPolicy,
} from "@/types/enums";
import type { PriceBreakdown } from "@/types/admin";
import { PermissionGate } from "@/components/shared/permission-gate";
import { Button } from "@/components/ui/button";

export default function AdminPricingPage() {
  const t = useTranslations("admin.catalog");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();
  const canReadPricing = hasPermission(PERMISSIONS.PRICING_READ);
  const canReadCourses = hasPermission(PERMISSIONS.COURSES_READ);

  // Calculator state
  const [planId, setPlanId] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [preview, setPreview] = useState<PriceBreakdown | null>(null);

  // Create Pricing Plan state
  const [planCourseId, setPlanCourseId] = useState("");
  const [planName, setPlanName] = useState("");
  const [planType, setPlanType] = useState<PricingPlanType>(
    PricingPlanType.Full
  );
  const [planPrice, setPlanPrice] = useState("");
  const [planDiscountedPrice, setPlanDiscountedPrice] = useState("");
  const [planInstallmentsCount, setPlanInstallmentsCount] = useState("3");
  const [planDueDay, setPlanDueDay] = useState("1");

  // Create Discount state
  const [discCode, setDiscCode] = useState("");
  const [discName, setDiscName] = useState("");
  const [discType, setDiscType] = useState<DiscountType>(
    DiscountType.Percentage
  );
  const [discValue, setDiscValue] = useState("20");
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

  const discountsQuery = useQuery({
    queryKey: ["admin", "discounts"],
    queryFn: () => listAdminDiscounts(1, 50),
    enabled: canReadPricing,
  });

  const createPlanMutation = useMutation({
    mutationFn: () => {
      const priceNum = Number(planPrice);
      const discNum = planDiscountedPrice.trim()
        ? Number(planDiscountedPrice)
        : null;
      const isInstallment = planType === PricingPlanType.Installment;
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

  const calcMutation = useMutation({
    mutationFn: () =>
      calculatePricePreview({
        planId,
        couponCodes: couponCode.trim() ? [couponCode.trim()] : undefined,
      }),
    onSuccess: (res) => {
      setPreview(res);
      setErrorBanner(null);
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  const createDiscountMutation = useMutation({
    mutationFn: () =>
      createAdminDiscount({
        code: discCode.trim() || null,
        name: discName.trim(),
        type: discType,
        value: Number(discValue),
        scope: DiscountScope.Global,
        isActive: true,
        stacking: StackingPolicy.Exclusive,
      }),
    onSuccess: () => {
      setDiscCode("");
      setDiscName("");
      setErrorBanner(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "discounts"] });
    },
    onError: (err) => setErrorBanner(formatApiError(err, tCommon("error"))),
  });

  function handleCalc(e: FormEvent) {
    e.preventDefault();
    if (!planId) return;
    calcMutation.mutate();
  }

  function handleCreatePlan(e: FormEvent) {
    e.preventDefault();
    const priceNum = Number(planPrice);
    if (!planCourseId || !planName.trim() || !Number.isFinite(priceNum) || priceNum <= 0) {
      setErrorBanner("Select a course, plan name, and price greater than 0.");
      return;
    }
    if (
      planDiscountedPrice.trim() &&
      (Number(planDiscountedPrice) < 0 || Number(planDiscountedPrice) > priceNum)
    ) {
      setErrorBanner("Discounted price must be between 0 and the base price.");
      return;
    }
    setErrorBanner(null);
    createPlanMutation.mutate();
  }

  function handleCreateDiscount(e: FormEvent) {
    e.preventDefault();
    if (!discName.trim()) return;
    const val = Number(discValue);
    if (!Number.isFinite(val) || val <= 0) {
      setErrorBanner("Discount value must be greater than 0.");
      return;
    }
    if (discType === DiscountType.Percentage && val > 100) {
      setErrorBanner("Percentage discount cannot exceed 100%.");
      return;
    }
    setErrorBanner(null);
    createDiscountMutation.mutate();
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

      {/* Price Preview Calculator */}
      <section className="rounded-xl border border-eleven-emerald/40 bg-card p-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
          <Calculator className="h-4 w-4 text-eleven-emerald" />
          <span>{t("calculator")}</span>
        </h2>

        <form
          onSubmit={handleCalc}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          <select
            required
            value={planId}
            onChange={(e) => setPlanId(e.target.value)}
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
          >
            <option value="">Select pricing plan...</option>
            {(plansQuery.data?.items ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({formatEGP(p.price, locale)})
              </option>
            ))}
          </select>
          <input
            type="text"
            dir="ltr"
            placeholder="Coupon code (optional)"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value)}
            className="h-10 rounded-lg border border-input bg-background px-3 font-mono text-sm"
          />
          <Button
            type="submit"
            variant="primary"
            disabled={calcMutation.isPending}
          >
            {t("calculator")}
          </Button>
        </form>

        {preview && (
          <div className="mt-4 space-y-3 rounded-lg bg-muted/40 p-4 text-sm tabular-nums">
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <span className="text-xs text-muted-foreground">Subtotal</span>
                <p className="font-bold">{formatEGP(preview.subtotal, locale)}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Discount</span>
                <p className="font-bold text-eleven-gold">
                  -{formatEGP(preview.discountTotal, locale)}
                </p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Final Total</span>
                <p className="text-lg font-extrabold text-eleven-emerald">
                  {formatEGP(preview.total, locale)}
                </p>
              </div>
            </div>
            {preview.installments && preview.installments.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2 text-xs">
                {preview.installments.map((amt, i) => (
                  <span
                    key={i}
                    className="rounded bg-background px-2 py-1 font-mono"
                  >
                    #{i + 1}: {formatEGP(amt, locale)}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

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
                  {c.translations?.find((tr) => tr.languageCode === "ar")?.title ||
                    c.slug}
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
              <option value={PricingPlanType.Installment}>Installment</option>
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
            {planType === PricingPlanType.Installment && (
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
                  {p.type === PricingPlanType.Installment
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

      {/* Create Discount */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-5">
        <PermissionGate permission={PERMISSIONS.PRICING_WRITE}>
          <h2 className="text-base font-bold text-foreground">
            {t("createDiscount")}
          </h2>
          <form
            onSubmit={handleCreateDiscount}
            className="grid grid-cols-1 gap-3 sm:grid-cols-5"
          >
            <input
              type="text"
              dir="ltr"
              placeholder="Code (e.g. SIBLING40)"
              value={discCode}
              onChange={(e) => setDiscCode(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 font-mono text-sm"
            />
            <input
              type="text"
              required
              placeholder="Discount name"
              value={discName}
              onChange={(e) => setDiscName(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            />
            <select
              value={discType}
              onChange={(e) =>
                setDiscType(Number(e.target.value) as DiscountType)
              }
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value={DiscountType.Percentage}>%</option>
              <option value={DiscountType.FixedAmount}>EGP</option>
            </select>
            <input
              type="number"
              min="0.01"
              max={discType === DiscountType.Percentage ? 100 : undefined}
              step="0.01"
              required
              value={discValue}
              onChange={(e) => setDiscValue(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm tabular-nums"
            />
            <Button
              type="submit"
              variant="primary"
              disabled={createDiscountMutation.isPending}
            >
              {tCommon("save")}
            </Button>
          </form>
        </PermissionGate>

        <div className="divide-y divide-border pt-2 text-sm">
          {(discountsQuery.data?.items ?? []).map((d) => (
            <div
              key={d.id}
              className="flex items-center justify-between py-2.5 text-xs"
            >
              <div>
                <span className="font-mono font-bold text-eleven-emerald">
                  {d.code || "AUTO"}
                </span>{" "}
                — <span className="font-medium">{d.name}</span>
              </div>
              <span className="font-mono tabular-nums">
                {d.value}
                {d.type === DiscountType.Percentage ? "%" : " EGP"} (used{" "}
                {d.usageCount})
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
