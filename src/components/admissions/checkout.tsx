"use client";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth/auth-context";
import { Link } from "@/i18n/navigation";
import { admissions as api } from "@/lib/api/admissions";
import { isApiRequestError } from "@/lib/api/errors";
import { normalizeCode } from "@/lib/admissions/domain";
import type { Selection, RequestDetail } from "@/types/admissions";
import {
  Badge,
  Summary,
  Input,
  Check,
  State,
  Fail,
  button,
  primary,
  hint,
  heading,
  row,
  card,
  useLabels,
  useOperation,
} from "./ui";

export function Success({ value }: { value: RequestDetail }) {
  const { t, dt } = useLabels(),
    r = value.request;
  return (
    <section className={card} role="status">
      <h2 className={heading}>
        {t("sent")} · <bdi>{r.requestNumber}</bdi>
      </h2>
      <Badge status={r.status} /> <span>{dt(r.createdAt)}</span>
      <p>{t("step" + r.status)}</p>
      <div className={row}>
        <Link className={primary} href={"/student/enrollment-requests/" + r.id}>
          {t("details")}
        </Link>
        <Link className={button} href="/student/enrollment-requests">
          {t("myRequests")}
        </Link>
      </div>
    </section>
  );
}
export function Checkout({
  selection,
  trial = false,
  full = false,
  original,
  names,
  done,
  lock,
  studentNotes,
  onNotes,
  initialCodes,
  onCodes,
}: {
  initialCodes?: string[];
  onCodes?: (v: string[]) => void;
  selection: Selection;
  studentNotes?: string;
  onNotes?: (s: string) => void;
  trial?: boolean;
  full?: boolean;
  original?: RequestDetail;
  names: Record<string, string>;
  done?: (d: RequestDetail) => void;
  lock?: (busy: boolean) => void;
}) {
  const { t, locale, cash } = useLabels(),
    { user } = useAuth(),
    { key, refresh } = useOperation();
  const [notes, write] = useState(original?.studentNotes ?? ""),
    [codes, set] = useState(
      (initialCodes ?? selection.couponCodes ?? []).map(normalizeCode),
    ),
    [draft, type] = useState(""),
    [error, fail] = useState(""),
    [accept, ack] = useState(""),
    [waiting, join] = useState(false);
  const [replace, edit] = useState<number | null>(null);
  const body = { ...selection, couponCodes: codes };
  const preview = useQuery({
    queryKey: ["admissions", user?.id, "quote", locale, body],
    queryFn: ({ signal }) => api.preview(body, signal),
    enabled: !trial,
    retry: false,
    gcTime: 0,
  });
  const quote = preview.data,
    reference = quote?.quoteReference;
  const approved =
    trial ||
    (!!reference &&
      !preview.isFetching &&
      !preview.error &&
      accept === reference &&
      !draft.trim() &&
      replace === null);
  const submit = useMutation({
    retry: false,
    mutationFn: () => {
      const payload = {
        ...(trial
          ? { cohortId: selection.cohortId }
          : {
              ...body,
              quoteReference: reference,
              studentNotes: (studentNotes ?? notes).trim() || null,
            }),
        ...(waiting ? { joinWaitlistIfFull: true } : {}),
      };
      return api.submit(
        { ...payload, clientRequestId: key([original?.request.id, payload]) },
        original?.request.id,
      );
    },
    onMutate: () => lock?.(true),
    onSuccess: (d) => {
      if (done) done(d);
      else void refresh();
    },
    onError: (e) => {
      if (
        isApiRequestError(e) &&
        (e.status === 409 || e.problem.title === "Admission.QuoteChanged")
      ) {
        ack("");
        if (!trial) void preview.refetch();
        void refresh();
      }
    },
    onSettled: () => lock?.(false),
  });
  if (submit.data) return <Success value={submit.data} />;
  function change(next: string[]) {
    ack("");
    set(next);
    onCodes?.(next);
    fail("");
    type("");
    edit(null);
    submit.reset();
  }
  return (
    <fieldset disabled={submit.isPending} className="min-w-0 space-y-5">
      {trial ? (
        <p className={hint}>{t("trialHint")}</p>
      ) : (
        <>
          {original && (
            <>
              <h3 className={heading}>{t("oldQuote")}</h3>
              <Summary quote={original.quote} names={names} />
              <h3 className={heading}>{t("newQuote")}</h3>
            </>
          )}
          <section className={card}>
            <form
              className={row}
              onSubmit={(e) => {
                e.preventDefault();
                const value = normalizeCode(draft);
                if (!value) return fail("Coupon_Invalid");
                if (codes.some((c, i) => c === value && i !== replace))
                  return fail("Coupon_Duplicate");
                change(
                  replace === null
                    ? [...codes, value]
                    : codes.map((c, i) => (i === replace ? value : c)),
                );
              }}
            >
              <Input
                label={t("promo")}
                dir="ltr"
                value={draft}
                maxLength={50}
                onChange={(e) => {
                  type(e.target.value);
                  fail("");
                }}
              />
              <button className={button} disabled={!draft.trim()}>
                {t(replace === null ? "apply" : "replace")}
              </button>
              {replace !== null && (
                <button
                  type="button"
                  className={button}
                  onClick={() => {
                    edit(null);
                    type("");
                    fail("");
                  }}
                >
                  {t("back")}
                </button>
              )}
            </form>
            <Fail error={error} />
            {codes.map((code, i) => (
              <div key={code} className={row}>
                <bdi>{code}</bdi>
                <span role="status">
                  {!preview.error &&
                  !preview.isFetching &&
                  quote?.applied.some(
                    (x) => x.code && normalizeCode(x.code) === code,
                  )
                    ? t("applied")
                    : t("checkCode")}
                </span>
                <button
                  className={button}
                  onClick={() => {
                    edit(i);
                    type(code);
                  }}
                >
                  {t("replace")}
                </button>
                <button
                  className={button}
                  onClick={() => change(codes.filter((c) => c !== code))}
                >
                  {t("remove")}
                </button>
              </div>
            ))}
            <State q={preview} />
            {preview.isFetching && !preview.isPending && (
              <p role="status">{t("loading")}</p>
            )}
          </section>
          {original && quote && !preview.error && !preview.isFetching && (
            <div
              role="status"
              className="space-y-2 rounded-xl bg-amber-500/10 p-4 text-amber-100"
            >
              {(["discountTotal", "total", "activationAmount"] as const).map(
                (field, i) =>
                  original.quote[field] !== quote[field] && (
                    <p key={field}>
                      {t(["savings", "total", "activation"][i])} ·{" "}
                      <del>{cash(original.quote[field])}</del> →{" "}
                      {cash(quote[field])}
                    </p>
                  ),
              )}
              {JSON.stringify(quote.schedule) !==
                JSON.stringify(original.quote.schedule) && (
                <p>{t("scheduleChanged")}</p>
              )}
            </div>
          )}
          {quote && !preview.error && !preview.isFetching && (
            <Summary quote={quote} names={names} />
          )}
          <Input
            label={t("studentNotes")}
            value={studentNotes ?? notes}
            onChange={(e) => (onNotes ?? write)(e.target.value)}
            maxLength={1000}
          />
          {reference && !preview.error && !preview.isFetching && (
            <Check
              checked={accept === reference}
              onChange={(e) => ack(e.target.checked ? reference : "")}
            >
              {t("accept")}
            </Check>
          )}
        </>
      )}
      {full && (
        <Check checked={waiting} onChange={(e) => join(e.target.checked)}>
          {t("optIn")}
        </Check>
      )}
      <Fail error={submit.error} />
      <div className={row}>
        <button
          className={primary}
          disabled={!approved || (full && !waiting) || submit.isPending}
          onClick={() => submit.mutate()}
        >
          {t(
            submit.isPending
              ? "loading"
              : original
                ? "reconfirm"
                : full
                  ? "join"
                  : trial
                    ? "book"
                    : "submit",
          )}
        </button>
        <Link className={button} href="/student/enrollment-requests">
          {t("myRequests")}
        </Link>
      </div>
    </fieldset>
  );
}
