"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@/i18n/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS as P } from "@/lib/auth/rbac";
import { admissions as api, catalog } from "@/lib/api/admissions";
import { period } from "@/lib/admissions/domain";
import type {
  AdmissionsFilter,
  AdminRow,
  RequestSummary,
} from "@/types/admissions";
import type { CourseDto } from "@/types/public";
import type { AdminCohortDto } from "@/types/admin";
import { Picker } from "./picker";
import { Dates } from "./promotions";
import {
  Fail,
  Input,
  Select,
  State,
  Pager,
  Badge,
  useDelayed,
  useLabels,
  card,
  heading,
  grid,
  row,
  hint,
  button,
} from "./ui";
export const studentPath = "/student/enrollment-requests",
  adminPath = "/admin/enrollment-requests";
const statuses = [
  "pending",
  "approved",
  "rejected",
  "waitlisted",
  "cancelled",
  "expired",
  "enrolled",
] as const;
function Result({
  item: r,
  review,
  group,
  course,
}: {
  course?: string | null;
  item: RequestSummary;
  review?: AdminRow;
  group?: AdminCohortDto;
}) {
  const { t, dt, cash } = useLabels();
  return (
    <article
      className={
        card +
        " grid items-center gap-3 space-y-0 xl:grid-cols-[1.1fr_1fr_1fr_auto]"
      }
    >
      <div>
        <strong>
          <bdi>{r.requestNumber}</bdi> · {t("kind" + r.kind)}
        </strong>
        <p>{course ?? r.courseId}</p>
        {review && (
          <p>
            {review.studentName}
            <br />
            <bdi className={hint}>{review.email}</bdi>
          </p>
        )}
        <p className={hint}>{dt(r.createdAt)}</p>
      </div>
      <div>
        <Badge status={r.status} />
        {r.needsConfirmation && (
          <p className="text-amber-200">{t("changed")}</p>
        )}
        {r.status === 1 && r.deadline && (
          <p>
            {t("deadline")} · {dt(r.deadline)}
          </p>
        )}
        {review?.waitlistPosition != null && (
          <p>
            {t("position")} {review.waitlistPosition}
          </p>
        )}
      </div>
      <div>
        <strong>{cash(r.total)}</strong>
        {group && (
          <p className={hint}>
            {group.code} · {t("seats")} {group.availableSeats ?? t("unlimited")}
          </p>
        )}
      </div>
      <div className="grid gap-2">
        <Link
          className={button}
          href={(review ? adminPath : studentPath) + "/" + r.id}
        >
          {t("details")}
        </Link>
        {!review && [0, 1, 3].includes(r.status) && <CancelOption id={r.id} />}
      </div>
    </article>
  );
}
function CancelOption({ id }: { id: string }) {
  const { t } = useLabels(),
    { user } = useAuth(),
    [check, enable] = useState(false);
  const q = useQuery({
    queryKey: ["admissions", user?.id, "cancel-option", id],
    enabled: check,
    queryFn: ({ signal }) => api.detail(id, signal),
  });
  if (!check)
    return (
      <button className={button} onClick={() => enable(true)}>
        {t("manage")}
      </button>
    );
  if (!q.data || q.error) return <State q={q} />;
  return q.data.canCancel ? (
    <Link className={button} href={studentPath + "/" + id + "#cancel-request"}>
      {t("cancel")}
    </Link>
  ) : (
    <span className={hint}>{t("nonCancelable")}</span>
  );
}
function useCourseNames(enabled: boolean) {
  const { locale } = useLabels();
  return useQuery({
    queryKey: ["admissions", "course-titles", locale],
    queryFn: ({ signal }) => catalog<CourseDto>("/courses", signal),
    enabled,
    staleTime: 300000,
    select: (list) => new Map(list.map((c) => [c.id, c.title])),
  });
}
export function MyRequests() {
  const { t } = useLabels(),
    { user, hasRole } = useAuth(),
    [status, set] = useState(""),
    [page, go] = useState(1);
  const params = {
    status: status === "" ? undefined : +status,
    page,
    pageSize: 10,
  };
  const allowed = hasRole("Student");
  const q = useQuery({
    queryKey: ["admissions", user?.id, "mine", params],
    queryFn: ({ signal }) => api.list(params, signal),
    enabled: allowed,
  });
  const titles = useCourseNames(allowed && !!q.data?.items.length);
  if (!allowed) return <Fail error="Admission_Student" />;
  return (
    <section className="space-y-4">
      <h1 className={heading}>{t("myRequests")}</h1>
      <div className={row}>
        <Select
          label={t("status")}
          empty={t("all")}
          options={statuses.map((_, i) => t("s" + i))}
          value={status}
          onChange={(e) => {
            set(e.target.value);
            go(1);
          }}
        />
        <button className={button} onClick={() => void q.refetch()}>
          {t("refresh")}
        </button>
        <Link className={button} href="/courses">
          {t("discover")}
        </Link>
      </div>
      <State q={q} empty={!q.data?.items.length} />
      {q.data?.items.map((r) => (
        <Result course={titles.data?.get(r.courseId)} item={r} key={r.id} />
      ))}
      <Pager data={q.data} set={go} />
    </section>
  );
}
export function Queue() {
  const { t, locale } = useLabels(),
    { user, hasPermission: can } = useAuth(),
    read = can(P.ADMISSIONS_READ),
    report = can(P.ADMISSIONS_REPORTS);
  const [f, set] = useState<AdmissionsFilter>({}),
    [range, dates] = useState(["", ""]);
  function change(p: AdmissionsFilter) {
    set({ ...f, page: 1, ...p });
  }
  const { from, to, invalid } = period(range[0], range[1]);
  const params = {
    ...f,
    studentName: useDelayed(f.studentName ?? ""),
    email: useDelayed(f.email ?? ""),
    promoCode: useDelayed(f.promoCode ?? ""),
    requestNumber: useDelayed(f.requestNumber ?? ""),
    from,
    to,
    pageSize: 10,
  };
  const stats = useQuery({
    queryKey: ["admissions", user?.id, "stats", from, to],
    queryFn: ({ signal }) => api.stats({ from, to }, signal),
    enabled: report && !invalid,
  });
  const q = useQuery({
    queryKey: ["admissions", user?.id, "queue", params],
    queryFn: ({ signal }) => api.queue(params, signal),
    enabled: read && !invalid,
  });
  const groups = useQuery({
    queryKey: ["admissions", user?.id, "cohorts", locale, undefined],
    queryFn: ({ signal }) =>
      catalog<AdminCohortDto>("/admin/cohorts", signal, false),
    enabled: read && can(P.COHORTS_READ),
  });
  const titles = useCourseNames(read && !!q.data?.items.length);
  if (!read && !report) return <Fail error="denied" />;
  return (
    <section className="space-y-4">
      <div className={row}>
        <h1 className={heading}>{t("admissions")}</h1>
        <button
          className={button}
          disabled={invalid}
          onClick={() => {
            if (read) void q.refetch();
            if (report) void stats.refetch();
            if (read && can(P.COHORTS_READ)) void groups.refetch();
          }}
        >
          {t("refresh")}
        </button>
      </div>
      <div className={grid}>
        <Dates
          value={range}
          change={(v) => {
            dates(v);
            change({});
          }}
        />
      </div>
      {report && !invalid && (
        <>
          <State q={stats} />
          {stats.data && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              {(["total", ...statuses, "conversionRate"] as const).map(
                (k, i) => (
                  <button
                    key={k}
                    disabled={!read || i === 8}
                    className="rounded-xl border border-border bg-card p-4 text-start enabled:hover:border-eleven-mint"
                    onClick={() =>
                      set({
                        status: i ? i - 1 : undefined,
                        sort: i === 4 ? "fifo" : "newest",
                      })
                    }
                  >
                    <span className={hint}>
                      {i === 0
                        ? t("requests")
                        : i === 8
                          ? t("conversion")
                          : t("s" + (i - 1))}
                    </span>
                    <strong className="block text-xl text-eleven-amber">
                      {stats.data[k]}
                      {i === 8 ? "%" : ""}
                    </strong>
                  </button>
                ),
              )}
            </div>
          )}
        </>
      )}
      {read && (
        <>
          <div className={card}>
            <div className={row}>
              <button
                className={button}
                onClick={() => change({ status: 3, sort: "fifo" })}
              >
                {t("fifo")}
              </button>
              <button
                className={button}
                onClick={() => {
                  set({});
                  dates(["", ""]);
                }}
              >
                {t("clear")}
              </button>
            </div>
            <div className={grid}>
              {(
                ["studentName", "email", "requestNumber", "promoCode"] as const
              ).map((k) => (
                <Input
                  key={k}
                  type="search"
                  label={t(k)}
                  value={f[k] ?? ""}
                  onChange={(e) => change({ [k]: e.target.value })}
                />
              ))}
              <Select
                label={t("status")}
                empty={t("all")}
                options={statuses.map((_, i) => t("s" + i))}
                value={f.status ?? ""}
                onChange={(e) =>
                  change({
                    status: e.target.value === "" ? undefined : +e.target.value,
                  })
                }
              />
              <Select
                label={t("sort")}
                options={["newest", "oldest", "name", "fifo"].map((k) => t(k))}
                value={["newest", "oldest", "name", "fifo"].indexOf(
                  f.sort ?? "newest",
                )}
                onChange={(e) =>
                  change({
                    sort: ["newest", "oldest", "name", "fifo"][+e.target.value],
                  })
                }
              />
              {can(P.COURSES_READ) && (
                <details>
                  <summary className="cursor-pointer py-3">
                    {t("courseIds")}
                  </summary>
                  <Picker
                    kind="courseIds"
                    single
                    ids={f.courseId ? [f.courseId] : []}
                    onChange={(v) =>
                      change({ courseId: v[0], cohortId: undefined })
                    }
                  />
                </details>
              )}
              {can(P.COHORTS_READ) && (
                <details>
                  <summary className="cursor-pointer py-3">
                    {t("cohortIds")}
                  </summary>
                  <Picker
                    kind="cohortIds"
                    courseId={f.courseId ?? undefined}
                    single
                    ids={f.cohortId ? [f.cohortId] : []}
                    onChange={(v) => change({ cohortId: v[0] })}
                  />
                </details>
              )}
            </div>
            {f.status === 3 && <p className={hint}>{t("fifoHint")}</p>}
          </div>
          {!invalid && (
            <>
              <State q={q} empty={!q.data?.items.length} />
              {q.data?.items.map((v) => (
                <Result
                  course={titles.data?.get(v.request.courseId)}
                  key={v.request.id}
                  item={v.request}
                  review={v}
                  group={groups.data?.find((c) => c.id === v.request.cohortId)}
                />
              ))}
              <Pager data={q.data} set={(page) => change({ page })} />
            </>
          )}
        </>
      )}
    </section>
  );
}
