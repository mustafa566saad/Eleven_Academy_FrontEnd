"use client";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "@/i18n/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS as P } from "@/lib/auth/rbac";
import { admissions as api } from "@/lib/api/admissions";
import { period, targets } from "@/lib/admissions/domain";
import type {
  AdminDiscountDto as Discount,
  DiscountFilters,
} from "@/types/admissions";
import { PromotionForm } from "./promo-form";
import {
  Input,
  Select,
  State,
  Fail,
  Pager,
  Confirm,
  Fact,
  useOperation,
  useDelayed,
  useLabels,
  card,
  row,
  grid,
  heading,
  primary,
  button,
  hint,
} from "./ui";

export function Dates({
  value,
  change,
}: {
  value: string[];
  change: (v: string[]) => void;
}) {
  const { t } = useLabels();
  return (
    <>
      {["from", "to"].map((k, i) => (
        <Input
          key={k}
          label={t(k) + " · " + t("cairoTime")}
          type="datetime-local"
          value={value[i]}
          onChange={(e) =>
            change(value.map((x, j) => (i === j ? e.target.value : x)))
          }
        />
      ))}
      {period(value[0], value[1]).invalid && <Fail error="datesInvalid" />}
    </>
  );
}
export default function Promotions() {
  const { user, hasPermission: can } = useAuth(),
    { t } = useLabels();
  const [filter, set] = useState<DiscountFilters>({}),
    [range, dates] = useState(["", ""]),
    [selected, open] = useState("");
  const search = useDelayed(filter.search ?? ""),
    { from, to, invalid } = period(range[0], range[1]);
  const params = { ...filter, from, to, search, pageSize: 10 },
    read = can(P.PRICING_READ),
    write = can(P.PRICING_WRITE);
  const list = useQuery({
    queryKey: ["admissions", user?.id, "promotions", params],
    queryFn: ({ signal }) => api.discounts(params, signal),
    enabled: read && !selected && !invalid,
  });
  const change = (patch: DiscountFilters) =>
    set({ ...filter, page: 1, ...patch });
  if (!read && !write) return <Fail error="denied" />;
  if (selected === "new" && write)
    return (
      <PromotionForm
        close={() => open("")}
        done={(v) => open(read ? v.id : "")}
      />
    );
  if (selected && read)
    return <Promotion key={selected} id={selected} close={() => open("")} />;
  return (
    <div className="space-y-5">
      <div className={row}>
        <h1 className={heading}>{t("promotions")}</h1>
        {write && (
          <button className={primary} onClick={() => open("new")}>
            {t("newPromo")}
          </button>
        )}
      </div>
      {read && (
        <>
          <div className={card}>
            <div className={grid}>
              <Input
                type="search"
                label={t("searchPromo")}
                value={filter.search ?? ""}
                onChange={(e) => change({ search: e.target.value })}
              />
              <Select
                label={t("type")}
                empty={t("all")}
                options={["", t("pct"), t("fixed")]}
                value={filter.type ?? ""}
                onChange={(e) => change({ type: +e.target.value || undefined })}
              />
              <Select
                label={t("scope")}
                empty={t("all")}
                options={["", ...[1, 2, 3, 4, 5].map((n) => t("scope" + n))]}
                value={filter.scope ?? ""}
                onChange={(e) =>
                  change({ scope: +e.target.value || undefined })
                }
              />
              {(["isActive", "available"] as const).map((k) => (
                <Select
                  key={k}
                  label={t(k)}
                  empty={t("all")}
                  options={[t("no"), t("yes")]}
                  value={filter[k] == null ? "" : Number(filter[k])}
                  onChange={(e) =>
                    change({
                      [k]:
                        e.target.value === ""
                          ? undefined
                          : !!Number(e.target.value),
                    })
                  }
                />
              ))}
              <Dates
                value={range}
                change={(v) => {
                  dates(v);
                  change({});
                }}
              />
            </div>
            <button
              className={button}
              onClick={() => {
                set({});
                dates(["", ""]);
              }}
            >
              {t("clear")}
            </button>
            <p className={hint}>{t("availability")}</p>
          </div>
          {!invalid && (
            <>
              <State q={list} empty={!list.data?.items.length} />
              <div className={grid}>
                {list.data?.items.map((d) => (
                  <article className={card} key={d.id}>
                    <Overview d={d} />
                    <button className={button} onClick={() => open(d.id)}>
                      {t("details")}
                    </button>
                  </article>
                ))}
              </div>
              <Pager data={list.data} set={(page) => change({ page })} />
            </>
          )}
        </>
      )}
    </div>
  );
}
function Overview({ d, full = false }: { d: Discount; full?: boolean }) {
  const { t, cash, dt } = useLabels();
  return (
    <div>
      <h2 className={heading}>
        {d.name} ·{" "}
        <bdi className="text-eleven-mint">{d.code || t("automatic")}</bdi>
      </h2>
      <Fact label={t("scope" + d.scope)}>
        {d.type === 1 ? d.value + "%" : cash(d.value)}
      </Fact>
      <Fact label={t("isActive")}>{t(d.isActive ? "yes" : "no")}</Fact>
      <Fact label={t("available")}>{t(d.isAvailable ? "yes" : "no")}</Fact>
      <Fact label={t("startsAt")}>{dt(d.startsAt)}</Fact>
      <Fact label={t("endsAt")}>{dt(d.endsAt)}</Fact>
      <Fact label={t("red0") + " / " + t("red1")}>
        {d.usageCount} / {d.reserved}
      </Fact>
      <Fact label={t("remaining")}>
        {d.globalLimit == null
          ? t("unlimited")
          : Math.max(0, d.globalLimit - d.usageCount - d.reserved)}
      </Fact>
      <Fact label={t("globalLimit")}>{d.globalLimit ?? t("unlimited")}</Fact>
      <Fact label={t("perStudentLimit")}>
        {d.perStudentLimit ?? d.perUserLimit ?? t("unlimited")}
      </Fact>
      <Fact label={t("stacking")}>
        {t(d.stacking === 1 ? "exclusive" : "stackable")}
      </Fact>
      <Fact label={t("cap")}>
        {d.maxDiscountAmount == null ? "—" : cash(d.maxDiscountAmount)}
      </Fact>
      <Fact label={t("audience")}>
        {d.eligibleStudentIds?.length ?? t("everyone")}
      </Fact>
      {full && (
        <>
          <Fact label={t("created")}>{dt(d.createdAt)}</Fact>
          <Fact label={t("updated")}>{dt(d.updatedAt)}</Fact>
          {targets(d).length > 0 && (
            <Fact label={t("targets")}>{targets(d).join(", ")}</Fact>
          )}
          {d.eligibleStudentIds?.length ? (
            <Fact label={t("eligibleStudentIds")}>
              {d.eligibleStudentIds.join(", ")}
            </Fact>
          ) : null}
        </>
      )}
    </div>
  );
}
function Promotion({ id, close }: { id: string; close: () => void }) {
  const { user, hasPermission: can } = useAuth(),
    { t } = useLabels(),
    { refresh, client } = useOperation();
  const [conflict, warn] = useState(false);
  const [edit, set] = useState<Discount | null>(null);
  const queryKey = ["admissions", user?.id, "promo", id];
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => api.discount(id, signal),
  });
  const d = query.data;
  function saved(v: Discount) {
    client.setQueryData(queryKey, v);
    set(null);
  }
  const action = useMutation({
    mutationFn: async (remove: boolean) =>
      remove
        ? api.remove(id)
        : api.status(id, { isActive: !d!.isActive, version: d!.version! }),
    onSuccess: (v) => {
      if (v) saved(v);
      else close();
      void refresh();
    },
    onError: () => void query.refetch(),
  });
  if (edit && can(P.PRICING_WRITE))
    return (
      <PromotionForm
        initial={edit}
        stale={() => {
          set(null);
          warn(true);
        }}
        done={saved}
        close={() => set(null)}
      />
    );
  return (
    <div className="space-y-4">
      <button className={button} onClick={close}>
        {t("promotions")}
      </button>
      <State q={query} />
      {conflict && <Fail error="Discount_Stale" />}
      {d && (
        <>
          <section className={card}>
            <Overview d={d} full />
            <Fail error={action.error} />
            <div className={row}>
              {can(P.PRICING_WRITE) && (
                <>
                  <button
                    className={button}
                    disabled={
                      query.isFetching || !d.version || action.isPending
                    }
                    onClick={() => {
                      warn(false);
                      set(d);
                    }}
                  >
                    {t("edit")}
                  </button>
                  <Confirm
                    title={t(d.isActive ? "disable" : "enable")}
                    disabled={!d.version || action.isPending}
                    accept={() => action.mutate(false)}
                  >
                    <p>
                      {d.name} · {t("availability")}
                    </p>
                  </Confirm>
                </>
              )}
              {can(P.PRICING_DELETE) && (
                <Confirm
                  title={t("delete")}
                  disabled={action.isPending}
                  accept={() => action.mutate(true)}
                >
                  <p>
                    {d.name} · {t("deleteHint")}
                  </p>
                </Confirm>
              )}
            </div>
          </section>
          {can(P.PRICING_REPORTS) && <Reports id={id} />}
        </>
      )}
    </div>
  );
}
function Reports({ id }: { id: string }) {
  const { t, cash, dt } = useLabels(),
    { user, hasPermission: can } = useAuth(),
    [range, dates] = useState(["", ""]),
    [status, set] = useState(""),
    [page, go] = useState(1);
  const { from, to, invalid } = period(range[0], range[1]),
    params = { from, to },
    filters = {
      ...params,
      page,
      pageSize: 10,
      status: status === "" ? undefined : +status,
    };
  const stats = useQuery({
    queryKey: ["admissions", user?.id, id, "stats", params],
    queryFn: ({ signal }) => api.statistics(id, params, signal),
    enabled: !invalid,
  });
  const history = useQuery({
    queryKey: ["admissions", user?.id, id, "uses", filters],
    queryFn: ({ signal }) => api.redemptions(id, filters, signal),
    enabled: !invalid,
  });
  const d = stats.data;
  return (
    <section className={card}>
      <h2 className={heading}>{t("reports")}</h2>
      <div className={grid}>
        <Dates
          value={range}
          change={(v) => {
            dates(v);
            go(1);
          }}
        />
      </div>
      {!invalid && (
        <>
          <State q={stats} />
          {d && (
            <div className={grid}>
              <div>
                <h3>{t("lifetime")}</h3>
                {(["redeemed", "reserved", "remaining"] as const).map((k) => (
                  <Fact key={k} label={t(k)}>
                    {d[k] ?? t("unlimited")}
                  </Fact>
                ))}
              </div>
              <div>
                <h3>{t("period")}</h3>
                {(
                  [
                    "uniqueStudents",
                    "periodRedemptions",
                    "discountGranted",
                    "netSales",
                    "refunds",
                  ] as const
                ).map((k, i) => (
                  <Fact key={k} label={t(k)}>
                    {i < 2 ? d[k] : cash(d[k], d.currency)}
                  </Fact>
                ))}
              </div>
            </div>
          )}
          <Select
            label={t("uses")}
            empty={t("all")}
            options={[0, 1, 2, 3].map((n) => t("red" + n))}
            value={status}
            onChange={(e) => {
              set(e.target.value);
              go(1);
            }}
          />
          <State q={history} empty={!history.data?.items.length} />
          {history.data?.items.map((r) => (
            <article key={r.id} className={card}>
              <strong>
                {r.code ?? t("automatic")} · {t("red" + r.status)} ·{" "}
                {r.savings != null ? cash(r.savings) : "—"}
              </strong>
              <Fact label={t("student")}>{r.studentId}</Fact>
              {(
                [
                  "appliedAt",
                  "redeemedAt",
                  "reservedUntil",
                  "releasedAt",
                ] as const
              ).map(
                (k) =>
                  r[k] && (
                    <Fact key={k} label={t(k)}>
                      {dt(r[k])}
                    </Fact>
                  ),
              )}
              {r.requestId && can(P.ADMISSIONS_READ) && (
                <Link
                  className={button}
                  href={"/admin/enrollment-requests/" + r.requestId}
                >
                  {t("details")}
                </Link>
              )}
              {r.enrollmentId && can(P.ENROLLMENTS_READ) && (
                <Link
                  className={button}
                  href={"/admin/enrollments?enrollmentId=" + r.enrollmentId}
                >
                  {r.enrollmentId}
                </Link>
              )}
            </article>
          ))}
          <Pager data={history.data} set={go} />
        </>
      )}
    </section>
  );
}
