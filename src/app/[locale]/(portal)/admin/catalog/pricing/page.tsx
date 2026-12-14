"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Calculator } from "lucide-react";
import {
  calculatePricePreview,
  createAdminDiscount,
  listAdminDiscounts,
  listAdminPricingPlans,
} from "@/lib/api/endpoints/admin";
import { isApiRequestError } from "@/lib/api/errors";
import { formatEGP } from "@/lib/format/currency";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS } from "@/lib/auth/rbac";
import { DiscountScope, DiscountType, StackingPolicy } from "@/types/enums";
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

  const [planId, setPlanId] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [preview, setPreview] = useState<PriceBreakdown | null>(null);

  const [discCode, setDiscCode] = useState("");
  const [discName, setDiscName] = useState("");
  const [discValue, setDiscValue] = useState("20");
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const plansQuery = useQuery({
    queryKey: ["admin", "pricing-plans"],
    queryFn: () => listAdminPricingPlans(1, 50),
    enabled: canReadPricing,
  });

  const discountsQuery = useQuery({
    queryKey: ["admin", "discounts"],
    queryFn: () => listAdminDiscounts(1, 50),
    enabled: canReadPricing,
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
    onError: (err) =>
      setErrorBanner(isApiRequestError(err) ? err.message : tCommon("error")),
  });

  const createDiscountMutation = useMutation({
    mutationFn: () =>
      createAdminDiscount({
        code: discCode.trim() || null,
        name: discName.trim(),
        type: DiscountType.Percentage,
        value: Number(discValue) || 10,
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
    onError: (err) =>
      setErrorBanner(isApiRequestError(err) ? err.message : tCommon("error")),
  });

  function handleCalc(e: FormEvent) {
    e.preventDefault();
    if (!planId) return;
    calcMutation.mutate();
  }

  function handleCreateDiscount(e: FormEvent) {
    e.preventDefault();
    if (!discName.trim()) return;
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
          <div className="mt-4 flex flex-wrap items-center gap-6 rounded-lg bg-muted/40 p-4 text-sm tabular-nums">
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
        )}
      </section>

      {/* Create Discount */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-5">
        <PermissionGate permission={PERMISSIONS.PRICING_WRITE}>
          <h2 className="text-base font-bold text-foreground">
            {t("createDiscount")}
          </h2>
          <form
            onSubmit={handleCreateDiscount}
            className="grid grid-cols-1 gap-3 sm:grid-cols-4"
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
            <input
              type="number"
              min={1}
              max={100}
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
