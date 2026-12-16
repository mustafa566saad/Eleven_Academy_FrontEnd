"use client";
import { useState } from "react";
import { isApiRequestError } from "@/lib/api/errors";
import { useMutation } from "@tanstack/react-query";
import type {
  AdminDiscountDto,
  CreateDiscountRequest,
} from "@/types/admissions";
import { admissions as api } from "@/lib/api/admissions";
import {
  discountUpdate,
  validMoney,
  normalizeCode,
  localTime,
  period,
  scopeFields,
  targets,
} from "@/lib/admissions/domain";
import { Picker } from "./picker";
import {
  useLabels,
  useOperation,
  Input,
  Select,
  Check,
  Fail,
  card,
  row,
  grid,
  heading,
  primary,
  button,
  hint,
} from "./ui";

export function PromotionForm({
  initial: d,
  done,
  close,
  stale,
}: {
  initial?: AdminDiscountDto;
  stale?: () => void;
  done: (value: AdminDiscountDto) => void;
  close: () => void;
}) {
  const { t } = useLabels(),
    { refresh } = useOperation();
  const [coded, codeMode] = useState(d ? !!d.code : true),
    [type, setType] = useState(d?.type ?? 1),
    [scope, setScope] = useState<AdminDiscountDto["scope"]>(d?.scope ?? 1),
    [ids, setIds] = useState(d ? targets(d) : []);
  const [restricted, restrict] = useState(!!d?.eligibleStudentIds?.length),
    [students, setStudents] = useState(d?.eligibleStudentIds ?? []);
  const [error, setError] = useState("");
  const target = scopeFields[scope];
  const mutation = useMutation({
    mutationFn: (body: CreateDiscountRequest) =>
      d ? api.update(d.id, discountUpdate(d, body)) : api.create(body),
    retry: false,
    onSuccess: (v) => {
      done(v);
      void refresh();
    },
    onError: (e) => {
      if (d) {
        if (isApiRequestError(e) && e.problem.title === "Discount.Stale")
          stale?.();
        void refresh();
      }
    },
  });
  return (
    <form
      className={card}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget),
          get = (k: string) => String(data.get(k) ?? "").trim();
        const { from, to, invalid } = period(get("startsAt"), get("endsAt"));
        const code = coded ? normalizeCode(get("code")) : null;
        if (
          !get("name") ||
          (coded && !code) ||
          !validMoney(get("value"), type === 1 ? 100 : undefined) ||
          (get("cap") && !validMoney(get("cap")))
        )
          return setError("Discount_Invalid");
        if (invalid) return setError("datesInvalid");
        if (target && !ids.length) return setError("Discount_Target");
        if (restricted && !students.length)
          return setError("Discount_Audience");
        setError("");
        mutation.mutate({
          name: get("name"),
          code,
          type,
          value: Number(get("value")),
          isActive: data.has("active"),
          scope,
          ...(target ? { [target]: ids } : {}),
          ...(restricted ? { eligibleStudentIds: students } : {}),
          startsAt:
            d?.startsAt && get("startsAt") === localTime(d.startsAt)
              ? d.startsAt
              : (from ?? null),
          endsAt:
            d?.endsAt && get("endsAt") === localTime(d.endsAt)
              ? d.endsAt
              : (to ?? null),
          globalLimit: Number(get("globalLimit")) || null,
          perStudentLimit: Number(get("perStudentLimit")) || null,
          maxDiscountAmount: Number(get("cap")) || null,
          stacking: Number(get("stacking")),
        });
      }}
    >
      <h2 className={heading}>{d ? t("edit") : t("newPromo")}</h2>
      <fieldset disabled={mutation.isPending} className="min-w-0 space-y-4">
        <div className={grid}>
          <Input
            required
            name="name"
            label={t("name")}
            defaultValue={d?.name}
            maxLength={150}
          />
          <Select
            label={t("mode")}
            options={[t("automatic"), t("promo")]}
            value={Number(coded)}
            onChange={(e) => codeMode(e.target.value === "1")}
          />
          {coded && (
            <Input
              label={t("code")}
              name="code"
              dir="ltr"
              defaultValue={d?.code ?? ""}
              maxLength={50}
              required
            />
          )}
          <Select
            label={t("type")}
            options={["", t("pct"), t("fixed")]}
            value={type}
            onChange={(e) => setType(+e.target.value)}
          />
          <Input
            name="value"
            label={t("value") + (type === 1 ? " (%)" : " (EGP)")}
            type="number"
            step="0.01"
            min="0.01"
            max={type === 1 ? 100 : undefined}
            required
            defaultValue={d?.value}
          />
          <Input
            name="cap"
            label={t("cap") + " (EGP)"}
            type="number"
            step="0.01"
            min="0.01"
            defaultValue={d?.maxDiscountAmount ?? ""}
          />
          <Check name="active" defaultChecked={d?.isActive ?? true}>
            {t("active")}
          </Check>
          <Select
            name="stacking"
            label={t("stacking")}
            options={["", t("exclusive"), t("stackable")]}
            defaultValue={d?.stacking ?? 1}
          />
        </div>
        <p className={hint}>{t("stackHint")}</p>
        {d && (
          <p>
            {t("red0")} {d.usageCount} · {t("red1")} {d.reserved}
          </p>
        )}
        <div className={grid}>
          {(
            ["globalLimit", "perStudentLimit", "startsAt", "endsAt"] as const
          ).map((k) => (
            <Limit
              key={k}
              name={k}
              value={
                k === "perStudentLimit"
                  ? (d?.perStudentLimit ?? d?.perUserLimit)
                  : d?.[k]
              }
            />
          ))}
        </div>
        <p className={hint}>{t("cairo")}</p>
        <Select
          label={t("scope")}
          options={["", ...[1, 2, 3, 4, 5].map((n) => t("scope" + n))]}
          value={scope}
          onChange={(e) => {
            setScope(+e.target.value);
            setIds([]);
          }}
        />
        {target && (
          <Picker key={target} kind={target} ids={ids} onChange={setIds} />
        )}
        <Check
          checked={restricted}
          onChange={(e) => restrict(e.target.checked)}
        >
          {t("specific")}
        </Check>
        {restricted ? (
          <>
            <p className={hint}>{t("sibling")}</p>
            <Picker
              kind="eligibleStudentIds"
              ids={students}
              onChange={setStudents}
            />
          </>
        ) : (
          <p>{t("everyone")}</p>
        )}
        <Fail error={error || mutation.error} />
        <div className={row}>
          <button
            type="submit"
            className={primary}
            disabled={!!d && !d.version}
          >
            {t(mutation.isPending ? "loading" : "save")}
          </button>
          <button type="button" className={button} onClick={close}>
            {t("back")}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
function Limit({
  name,
  value,
}: {
  name: string;
  value?: number | string | null;
}) {
  const { t } = useLabels(),
    [off, toggle] = useState(value == null),
    time = name.endsWith("At");
  return (
    <div>
      <Check checked={off} onChange={(e) => toggle(e.target.checked)}>
        {t(name)} · {t(time ? "openTime" : "unlimited")}
      </Check>
      <Input
        name={name}
        label={t(name)}
        disabled={off}
        required={!off}
        type={time ? "datetime-local" : "number"}
        min={time ? undefined : 1}
        step={1}
        defaultValue={
          typeof value === "string" ? localTime(value) : (value ?? "")
        }
      />
    </div>
  );
}
