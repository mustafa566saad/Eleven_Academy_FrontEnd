"use client";
import { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "@/i18n/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS as P } from "@/lib/auth/rbac";
import { admissions as api } from "@/lib/api/admissions";
import type { RequestDetail, AdminDetail } from "@/types/admissions";
import { Checkout } from "./checkout";
import { Review } from "./review";
import {
  useLabels,
  useOperation,
  Summary,
  State,
  Fail,
  Fact,
  Badge,
  Input,
  Confirm,
  button,
  primary,
  row,
  card,
  heading,
  hint,
  grid,
} from "./ui";
function Deadline({ at }: { at: string }) {
  const { t, dt } = useLabels(),
    { client } = useOperation(),
    [seconds, set] = useState<number>(),
    handled = useRef(false);
  useEffect(() => {
    function tick() {
      const remaining = Math.ceil((Date.parse(at) - Date.now()) / 1000);
      set(remaining);
      if (remaining <= 0 && !handled.current) {
        handled.current = true;
        void client.invalidateQueries({ queryKey: ["admissions"] });
      }
    }
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [at, client]);
  return (
    <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-4 text-amber-100">
      <strong>
        {t("deadline")} · {dt(at)} · {t("cairoTime")}
      </strong>
      {seconds != null && (
        <p>
          {seconds <= 0 ? (
            t("elapsed")
          ) : (
            <bdi dir="ltr">
              {[
                Math.floor(seconds / 3600),
                Math.floor(seconds / 60) % 60,
                seconds % 60,
              ]
                .map((n) => String(n).padStart(2, "0"))
                .join(":")}
            </bdi>
          )}
        </p>
      )}
      <p>{t("expires")}</p>
    </div>
  );
}
export default function Detail({ admin = false }: { admin?: boolean }) {
  const { id } = useParams<{ id: string }>(),
    { user, hasPermission, hasRole } = useAuth(),
    { t, dt, cash, locale } = useLabels(),
    { key, refresh, client } = useOperation();
  const [reviewError, report] = useState<unknown>();
  const [reason, write] = useState(""),
    [show, toggle] = useState(false),
    [notice, notify] = useState("");
  const allowed = admin ? hasPermission(P.ADMISSIONS_READ) : hasRole("Student");
  const queryKey = [
    "admissions",
    user?.id,
    locale,
    admin ? "review" : "detail",
    id,
  ];
  const q = useQuery<AdminDetail | RequestDetail>({
    queryKey,
    queryFn: ({ signal }) =>
      admin ? api.review(id, signal) : api.detail(id, signal),
    enabled: allowed,
    refetchInterval: 60000,
  });
  function update(v: RequestDetail | AdminDetail) {
    client.setQueryData(queryKey, v);
    report(null);
    notify("saved");
    toggle(false);
    void refresh();
  }
  const cancel = useMutation({
    mutationFn: () =>
      api.cancel(id, {
        reason: reason.trim() || null,
        clientRequestId: key([id, reason.trim()]),
      }),
    retry: false,
    onSuccess: update,
    onError: () => void q.refetch(),
  });
  if (!allowed) return <Fail error="denied" />;
  if (!q.data || q.error) return <State q={q} />;
  const a = "detail" in q.data ? q.data : null,
    d = "detail" in q.data ? q.data.detail : q.data,
    r = d.request;
  const names: Record<string, string> = {};
  for (const seat of d.seats) {
    names[seat.courseId] = seat.title;
    names[seat.cohortId] = seat.code;
  }
  return (
    <div className="space-y-5">
      <div className={row}>
        <Link
          className={button}
          href={
            admin
              ? "/admin/enrollment-requests"
              : "/student/enrollment-requests"
          }
        >
          {t(admin ? "admissions" : "myRequests")}
        </Link>
        <button
          className={button}
          disabled={q.isFetching}
          onClick={() => void q.refetch()}
        >
          {t("refresh")}
        </button>
      </div>
      {notice && (
        <p role="status" className="text-eleven-mint">
          {t(notice)}
        </p>
      )}
      <section className={card}>
        <div className={row}>
          <h1 className={heading}>
            <bdi>{r.requestNumber}</bdi> · {t("kind" + r.kind)}
          </h1>
          <Badge status={r.status} />
        </div>
        {a && (
          <>
            <strong>
              {a.studentName} · {a.email}
            </strong>
            <p>{a.studentId}</p>
            {a.waitlistPosition != null && (
              <p>
                {t("position")} {a.waitlistPosition} · {t("fifoHint")}
              </p>
            )}
          </>
        )}
        <p>{t("step" + r.status)}</p>
        {r.needsConfirmation && (
          <p role="alert" className="text-amber-200">
            {t("changed")}
          </p>
        )}
        {r.status === 1 && r.deadline && (
          <Deadline key={r.deadline} at={r.deadline} />
        )}
        {d.reason && <Fact label={t("reason")}>{d.reason}</Fact>}
        {d.studentNotes && (
          <Fact label={t("studentNotes")}>{d.studentNotes}</Fact>
        )}
        {d.returnDue > 0 && (
          <p role="alert" className="text-amber-200">
            {t("returnDue")} · {cash(d.returnDue)}
          </p>
        )}
      </section>
      <div className={grid}>
        <section className={card}>
          <h2 className={heading}>{t("program")}</h2>
          {d.seats.map((s) => (
            <div key={s.cohortId}>
              <strong>
                {s.title} · {s.code}
              </strong>
              {r.kind === 1 && s.cohortId === r.cohortId && (
                <p className="text-eleven-mint">{t("billing")}</p>
              )}
              <p>{s.instructors.join(" · ")}</p>
              {s.enrollmentId && (
                <>
                  <p className={hint}>{s.enrollmentId}</p>
                  {admin ? (
                    hasPermission(P.ENROLLMENTS_READ) && (
                      <Link
                        className={button}
                        href={
                          "/admin/enrollments?enrollmentId=" + s.enrollmentId
                        }
                      >
                        {t("enrollment")}
                      </Link>
                    )
                  ) : (
                    <Link
                      className={button}
                      href={"/student/cohorts/" + s.cohortId}
                    >
                      {t("openGroup")}
                    </Link>
                  )}
                </>
              )}
            </div>
          ))}
          {r.kind === 2 && <p>{t("trialHint")}</p>}
          {!admin && r.status === 6 && (
            <Link className={button} href="/student/enrollments">
              {t("enrollment")}
            </Link>
          )}
          <Fact label={t("received")}>{cash(d.received)}</Fact>
          <Fact label={t(r.status === 1 ? "activationDue" : "due")}>
            {cash(d.amountDue)}
          </Fact>
          <Fact label={t("returnDue")}>{cash(d.returnDue)}</Fact>
        </section>
        <Summary quote={d.quote} names={names} />
      </div>
      <Fail error={reviewError} />
      {a ? (
        <Review
          report={(e) => {
            notify("");
            report(e);
          }}
          key={JSON.stringify([d.version, d.received, d.returnDue, r.deadline])}
          value={a}
          save={update}
        />
      ) : (
        <>
          {d.canReconfirm && (
            <section className={card}>
              <button className={primary} onClick={() => toggle(!show)}>
                {t("reviewPrice")}
              </button>
              {show && (
                <Checkout
                  key={d.version}
                  original={d}
                  selection={d.quote.selection}
                  names={names}
                  done={update}
                />
              )}
            </section>
          )}
          {d.canCancel && (
            <section id="cancel-request" className={card}>
              <Input
                label={t("optionalReason")}
                value={reason}
                onChange={(e) => write(e.target.value)}
              />
              <Confirm
                title={t("cancel")}
                accept={() => cancel.mutate()}
                disabled={cancel.isPending}
              >
                <p>
                  {r.requestNumber} · {t("cancelHint")}
                </p>
              </Confirm>
              <Fail error={cancel.error} />
            </section>
          )}
          {[2, 4, 5].includes(r.status) && (
            <Link
              className={button}
              href={
                d.quote.selection.packageId
                  ? "/enroll?packageId=" + d.quote.selection.packageId
                  : "/enroll?course=" + r.courseId
              }
            >
              {t("again")}
            </Link>
          )}
        </>
      )}
      <section className={card}>
        <h2 className={heading}>
          {t("history")} · {t("cairoTime")}
        </h2>
        <Fact label={t("created")}>{dt(r.createdAt)}</Fact>
        {(
          ["updatedAt", "reviewedAt", "approvedAt", "cancelledAt"] as const
        ).map(
          (k) =>
            d[k] && (
              <Fact key={k} label={t(k)}>
                {dt(d[k])}
              </Fact>
            ),
        )}
        <ol className="space-y-3 border-s border-border ps-4">
          {d.history.map((event, i) => (
            <li key={i}>
              <Badge status={event.status} /> {dt(event.at)}
              <p>{event.reason}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
