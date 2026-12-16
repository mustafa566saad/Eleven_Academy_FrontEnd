"use client";
import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@/i18n/navigation";
import { admissions as api } from "@/lib/api/admissions";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS as P } from "@/lib/auth/rbac";
import { requestActions, validMoney } from "@/lib/admissions/domain";
import type { AdminDetail } from "@/types/admissions";
import {
  Fail,
  Input,
  Confirm,
  Fact,
  card,
  row,
  heading,
  hint,
  button,
  useLabels,
  useOperation,
} from "./ui";
const permissions = {
  approve: P.ADMISSIONS_APPROVE,
  reject: P.ADMISSIONS_REJECT,
  cancel: P.ADMISSIONS_CANCEL,
  waitlist: P.ADMISSIONS_WAITLIST,
  payments: P.PAYMENTS_WRITE,
  "cash-return": P.PAYMENTS_REFUND,
};
type Action = keyof typeof permissions;
export function Review({
  value: v,
  save,
  report,
}: {
  value: AdminDetail;
  report: (e: unknown) => void;
  save: (v: AdminDetail) => void;
}) {
  const { hasPermission: can } = useAuth(),
    { t, dt, cash } = useLabels(),
    { key, refresh } = useOperation();
  const d = v.detail,
    r = d.request;
  const [reason, explain] = useState(""),
    [notes, write] = useState(""),
    [amount, set] = useState("");
  const max =
    (Math.round(d.quote.total * 100) - Math.round(d.received * 100)) / 100;
  const [expired, setExpired] = useState(
    () => !!r.deadline && Date.parse(r.deadline) <= Date.now(),
  );
  useEffect(() => {
    if (!r.deadline) return;
    const delay = Date.parse(r.deadline) - Date.now();
    if (delay > 2147483647) return;
    const timer = setTimeout(() => setExpired(true), Math.max(0, delay));
    return () => clearTimeout(timer);
  }, [r.deadline]);
  const actions = requestActions(r.status, d.returnDue, r.needsConfirmation);
  const allowed = (Object.keys(actions) as Action[]).filter(
    (k) => actions[k] && can(permissions[k]) && can(P.ADMISSIONS_READ),
  );
  const act = useMutation({
    retry: false,
    mutationFn: (action: Action) => {
      const comment = notes.trim() || null;
      if (action === "cash-return")
        return api.cash(r.id, {
          clientRequestId: key([action, r.id, d.returnDue]),
        });
      if (action === "payments")
        return api.payment(r.id, {
          amount: Number(amount),
          notes: comment,
          clientRequestId: key([action, r.id, Number(amount), comment]),
        });
      const body = {
        version: d.version,
        reason: reason.trim() || null,
        adminNotes: comment,
      };
      return api.decide(r.id, action, {
        ...body,
        clientRequestId: key([action, r.id, body]),
      });
    },
    onSuccess: save,
    onError: (e) => {
      report(e);
      void refresh();
    },
  });
  return (
    <>
      {allowed.length > 0 && (
        <section className={card}>
          <h2 className={heading}>{t("review")}</h2>
          <fieldset className="min-w-0 space-y-3" disabled={act.isPending}>
            {allowed.some((k) => k !== "cash-return" && k !== "payments") && (
              <Input
                label={t("publicReason")}
                value={reason}
                onChange={(e) => explain(e.target.value)}
                maxLength={1000}
              />
            )}
            {allowed.includes("payments") && (
              <>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={max}
                  label={t("amount") + " · " + t("max") + " " + cash(max)}
                  value={amount}
                  onChange={(e) => set(e.target.value)}
                />
                <p className={hint}>{t("partial")}</p>
                {amount && !validMoney(amount, max) && (
                  <Fail error="Admission_Payment" />
                )}
              </>
            )}
            {!allowed.includes("cash-return") && (
              <Input
                label={t("private")}
                value={notes}
                onChange={(e) => write(e.target.value)}
                maxLength={1000}
              />
            )}
            <div className={row}>
              {allowed.map((k) => (
                <Confirm
                  key={k}
                  title={t(k)}
                  disabled={
                    act.isPending ||
                    (k === "reject" && !reason.trim()) ||
                    (k === "payments" && (!validMoney(amount, max) || expired))
                  }
                  accept={() => act.mutate(k)}
                >
                  <strong>
                    {v.studentName} · {r.requestNumber}
                  </strong>
                  <p>
                    {d.seats.map((s) => s.title + " · " + s.code).join(" · ")}
                  </p>
                  <p>{t(k + "Hint")}</p>
                  {k === "approve" &&
                    d.quote.applied.map((x) => (
                      <Fact key={x.id} label={x.code || t("automatic")}>
                        {cash(x.amountOff)}
                      </Fact>
                    ))}
                  <Fact label={t("total")}>{cash(d.quote.total)}</Fact>
                  {k === "payments" ? (
                    <Fact label={t("amount")}>{cash(Number(amount))}</Fact>
                  ) : k === "cash-return" ? (
                    <Fact label={t("returnDue")}>{cash(d.returnDue)}</Fact>
                  ) : (
                    <>
                      <Fact label={t("activation")}>
                        {cash(d.quote.activationAmount)}
                      </Fact>
                      <p>{reason}</p>
                    </>
                  )}
                </Confirm>
              ))}
            </div>
          </fieldset>
        </section>
      )}
      <section className={card}>
        <h2 className={heading}>{t("receipts")}</h2>
        {!v.receipts.length && <p>{t("empty")}</p>}
        {v.receipts.map((p) => (
          <div key={p.id}>
            <strong>
              {cash(p.amount)} · {dt(p.at)}
            </strong>
            <p>
              {p.id} · {p.receivedBy}
            </p>
            <p>{p.notes}</p>
            {p.returnDue && (
              <strong className="text-amber-200">{t("returnDue")}</strong>
            )}
            {p.returnedAt && (
              <p>
                {t("returned")} · {dt(p.returnedAt)} · {p.returnedBy}
              </p>
            )}
            {p.paymentId && (
              <p>
                {t("paymentId")} · {p.paymentId}{" "}
                {can(P.PAYMENTS_REFUND) && (
                  <Link
                    className={button}
                    href={"/admin/enrollments?refund=" + p.paymentId}
                  >
                    {t("refund")}
                  </Link>
                )}
              </p>
            )}
          </div>
        ))}
      </section>
      <section className={card}>
        <h2 className={heading}>{t("uses")}</h2>
        {!v.uses.length && <p>{t("empty")}</p>}
        {v.uses.map((u) => (
          <Fact
            key={u.discountId}
            label={(u.code ?? t("automatic")) + " · " + t("red" + u.status)}
          >
            {u.savings != null && cash(u.savings)}{" "}
            {u.reservedUntil && dt(u.reservedUntil)}
          </Fact>
        ))}
      </section>
      <section className={card}>
        <h2 className={heading}>{t("private")}</h2>
        <p>{v.adminNotes}</p>
        <Fact label={t("reviewer")}>{v.reviewerId ?? "—"}</Fact>
        {v.history.map((h, i) => (
          <div key={i}>
            <strong>
              {dt(h.event.at)} · {t("s" + h.event.status)}
            </strong>
            <p>
              {h.actor} · {h.adminNotes}
            </p>
          </div>
        ))}
      </section>
    </>
  );
}
