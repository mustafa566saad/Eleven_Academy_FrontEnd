"use client";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type ComponentProps,
} from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { isApiRequestError } from "@/lib/api/errors";
import { date, money, operationKey } from "@/lib/admissions/domain";
import type { PriceBreakdown, Quote } from "@/types/admissions";
import type { PagedResult } from "@/types/api";
import { CheckCircle2, Clock, AlertCircle } from "lucide-react";

export const card =
  "min-w-0 space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-6 [overflow-wrap:anywhere]";
export const row = "flex flex-wrap items-center gap-3";
export const grid = "grid gap-4 sm:grid-cols-2";
export const heading = "text-xl font-bold tracking-tight";
export const hint = "text-sm leading-relaxed text-muted-foreground";
export const button =
  "inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-secondary px-4 py-2 text-sm font-semibold hover:border-eleven-mint focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 disabled:cursor-not-allowed";
export const primary =
  button + " bg-eleven-mint! text-eleven-obsidian hover:brightness-90";
export const field =
  "block min-h-11 min-w-0 w-full rounded-xl border border-border bg-background px-3 py-2 text-base text-foreground focus:border-ring focus:outline-ring";
export function useLabels() {
  const t = useTranslations("admissions"),
    locale = useLocale();
  return {
    t,
    locale,
    dt: (value?: string | null) => date(value, locale),
    cash: (n: number, c?: string) => money(n, locale, c),
  };
}
export function Input({
  label,
  ...props
}: ComponentProps<"input"> & { label: string }) {
  return (
    <label className="grid min-w-0 gap-1 text-sm">
      {label}
      <input className={field} {...props} />
    </label>
  );
}
export function Select({
  label,
  options,
  empty,
  ...props
}: ComponentProps<"select"> & {
  label: string;
  options: string[];
  empty?: string;
}) {
  return (
    <label className="grid min-w-0 gap-1 text-sm">
      {label}
      <select className={field} {...props}>
        {empty && <option value="">{empty}</option>}
        {options.map(
          (v, i) =>
            v && (
              <option key={i} value={i}>
                {v}
              </option>
            ),
        )}
      </select>
    </label>
  );
}
export function Check({ children, ...props }: ComponentProps<"input">) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input
        type="checkbox"
        className="size-5 shrink-0 accent-eleven-mint"
        {...props}
      />
      {children}
    </label>
  );
}
export function Fact({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-b border-border/60 py-2">
      <span className={hint}>{label}</span>
      <strong className="min-w-0">{children}</strong>
    </div>
  );
}
export function Fail({ error, retry }: { error: unknown; retry?: () => void }) {
  const { t } = useLabels();
  if (!error) return null;
  const api = isApiRequestError(error) ? error : null;
  const code = String(
    api?.problem.code ?? api?.problem.title ?? error,
  ).replaceAll(".", "_");
  const fallback =
    api?.status === 403
      ? "denied"
      : api?.status === 401
        ? "login"
        : api?.status === 404
          ? "missing"
          : api?.status === 409
            ? "conflict"
            : api?.status === 400
              ? "invalid"
              : "failed";
  return (
    <div
      className="space-y-2 rounded-xl border border-rose-400/50 bg-rose-500/10 p-3 text-sm text-rose-200"
      role="alert"
    >
      <p>{t(t.has(code) ? code : fallback)}</p>
      {api &&
        Object.keys(api.errors).map((k) => (
          <p key={k}>
            {k.replace(/^\$\./, "")} · {t("invalid")}
          </p>
        ))}
      {retry && (
        <button className={button} type="button" onClick={retry}>
          {t("retry")}
        </button>
      )}
    </div>
  );
}
export function State({
  q,
  empty = false,
}: {
  q: { isPending: boolean; error: unknown; refetch: () => unknown };
  empty?: boolean;
}) {
  const { t } = useLabels();
  if (q.error) return <Fail error={q.error} retry={() => q.refetch()} />;
  return q.isPending || empty ? (
    <p
      role="status"
      className={q.isPending ? "animate-pulse rounded-xl bg-muted p-4" : hint}
    >
      {t(q.isPending ? "loading" : "empty")}
    </p>
  ) : null;
}
export function Pager({
  data,
  set,
}: {
  data?: PagedResult<unknown>;
  set: (page: number) => void;
}) {
  const { t } = useLabels();
  if (!data || !data.totalCount) return null;
  return (
    <div className={row}>
      <button
        type="button"
        className={button}
        disabled={!data.hasPreviousPage}
        onClick={() => set(data.page - 1)}
      >
        {t("prev")}
      </button>
      <span aria-live="polite">
        <span className="text-eleven-amber">{data.page}</span> / {data.totalPages} · {data.totalCount} {t("results")}
      </span>
      <button
        type="button"
        className={button}
        disabled={!data.hasNextPage}
        onClick={() => set(data.page + 1)}
      >
        {t("next")}
      </button>
    </div>
  );
}
export function Confirm({
  title,
  children,
  accept,
  disabled = false,
}: {
  title: string;
  children: ReactNode;
  accept: () => void;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId(),
    { t } = useLabels();
  return (
    <>
      <button
        type="button"
        className={button}
        disabled={disabled}
        onClick={() => ref.current?.showModal()}
      >
        {title}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={id}
        className={
          card +
          " m-auto max-h-[85dvh] w-[min(28rem,92vw)] overflow-y-auto text-foreground backdrop:bg-black/75"
        }
      >
        <h3 className={heading} id={id}>
          {title}
        </h3>
        {children}
        <div className={row}>
          <button
            type="button"
            className={button}
            onClick={() => ref.current?.close()}
          >
            {t("back")}
          </button>
          <button
            type="button"
            disabled={disabled}
            className={primary}
            onClick={() => {
              ref.current?.close();
              accept();
            }}
          >
            {t("confirm")}
          </button>
        </div>
      </dialog>
    </>
  );
}
export function useOperation() {
  const client = useQueryClient(),
    [key] = useState(operationKey);
  const refresh = () =>
    client.invalidateQueries({
      predicate: (q) =>
        q.queryKey[2] !== "quote" &&
        [
          "admissions",
          "admin",
          "me",
          "student",
          "notifications",
          "public",
        ].includes(String(q.queryKey[0])),
    });
  return { key, refresh, client };
}
export function useDelayed(value: string) {
  const [term, set] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => set(value), 300);
    return () => clearTimeout(timer);
  }, [value]);
  return term;
}
export function Badge({ status }: { status: number }) {
  const { t } = useLabels(),
    good = status === 6 || status === 1,
    bad = [2, 4, 5].includes(status),
    Icon = good ? CheckCircle2 : bad ? AlertCircle : Clock;
  return (
    <span
      className={
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold " +
        (good
          ? "bg-emerald-400/10 text-emerald-300"
          : bad
            ? "bg-rose-400/10 text-rose-200"
            : "bg-amber-400/10 text-amber-200")
      }
    >
      <Icon aria-hidden size={16} />
      {t("s" + status)}
    </span>
  );
}
export function Summary({
  quote: q,
  names = {},
}: {
  quote: Quote | PriceBreakdown;
  names?: Record<string, string>;
}) {
  const { t, dt, cash } = useLabels(),
    price = (n: number) => cash(n, q.currency);
  return (
    <section className={card} aria-live="polite">
      <h3 className={heading}>
        {t("summary")} {q.planType && "· " + t("plan" + q.planType)}
      </h3>
      <Fact label={t("original")}>{price(q.originalAmount)}</Fact>
      <Fact label={t("subtotal")}>{price(q.subtotal)}</Fact>
      {q.applied.map((d) => (
        <div key={d.id} className="text-eleven-mint">
          <Fact
            label={
              (d.code || t("automatic")) +
              " · " +
              (d.type === 1 ? d.value + "%" : price(d.value))
            }
          >
            − {price(d.amountOff)}
          </Fact>
          {Object.entries(d.allocations ?? {}).map(([id, n]) => (
            <Fact key={id} label={names[id] ?? id}>
              {price(n)}
            </Fact>
          ))}
        </div>
      ))}
      {"rejected" in q &&
        q.rejected.map((d) => (
          <p key={d.id} role="alert" className="text-amber-200">
            {t("rejected")} · {t("reject" + d.reason)} · {d.id}
          </p>
        ))}
      <Fact label={t("savings")}>{price(q.discountTotal)}</Fact>
      <Fact label={t("total")}>
        <span className="text-xl text-eleven-amber">{price(q.total)}</span>
      </Fact>
      <Fact label={t("activation")}>{price(q.activationAmount)}</Fact>
      {q.schedule.length
        ? q.schedule.map((x) => (
            <Fact
              key={x.sequence}
              label={
                t("installment") + " " + x.sequence + " · " + dt(x.dueDate)
              }
            >
              {price(x.amount)}
            </Fact>
          ))
        : q.installments.map((n, i) => (
            <Fact key={i} label={t("installment") + " " + (i + 1)}>
              {price(n)}
            </Fact>
          ))}
      {q.recheckAtApproval && <p className={hint}>{t("recheck")}</p>}
    </section>
  );
}
