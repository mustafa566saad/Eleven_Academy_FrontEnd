"use client";
import { useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Link } from "@/i18n/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { apiClient } from "@/lib/api/client";
import { admissions as api } from "@/lib/api/admissions";
import type {
  PublicPackage,
  AvailableCohort,
  RequestDetail,
} from "@/types/admissions";
import type { PagedResult } from "@/types/api";
import type { CourseDto, CourseDetailDto } from "@/types/public";
import { Checkout, Success } from "../admissions/checkout";
import {
  useLabels,
  State,
  Fail,
  useOperation,
  card,
  heading,
  grid,
  row,
  hint,
  button,
  primary,
} from "../admissions/ui";

function useCourses(ids: string[]) {
  const { locale } = useLabels();
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: ["admissions", "course", locale, id],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        apiClient.get<CourseDetailDto>("/courses/" + id, {
          signal,
          skipAuth: true,
        }),
      staleTime: 300000,
    })),
  });
}
export function CourseBooking({
  course,
  groups,
  plan,
}: {
  course: string;
  groups: string;
  plan: string;
}) {
  const { locale, t } = useLabels();
  const byId = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(course);
  const result = useQuery({
    queryKey: ["admissions", "booking-course", locale, course],
    queryFn: async ({ signal }) => {
      const options = { signal, skipAuth: true };
      if (byId) return apiClient.get<CourseDto>("/courses/" + course, options);
      const data = await apiClient.get<PagedResult<CourseDto>>("/courses", {
        ...options,
        params: { slug: course, page: 1, pageSize: 1 },
      });
      return data.items.find((item) => item.slug === course) ?? null;
    },
    retry: false,
  });
  if (result.error || result.isPending) return <State q={result} />;
  if (!result.data) return <Fail error="missing" />;
  return (
    <>
      <h2 className={heading}>{result.data.title || t("kind0")}</h2>
      <EnrollmentSteps
        key={result.data.id}
        courseId={result.data.id}
        groups={groups}
        plan={plan}
      />
    </>
  );
}
function PackageCard({ pkg }: { pkg: PublicPackage }) {
  const { t, cash } = useLabels(),
    courses = useCourses(pkg.courseIds);
  return (
    <article className={card}>
      <h2 className={heading}>{pkg.name}</h2>
      <p>{pkg.description}</p>
      <ul>
        {courses.map((q, i) => (
          <li key={pkg.courseIds[i]} className="mb-2">
            <State q={q} />
            <strong>{q.data?.title}</strong>
            <p className={hint}>{q.data?.shortDescription}</p>
          </li>
        ))}
      </ul>
      <strong className="block text-xl text-eleven-amber">
        {cash(pkg.price, pkg.currency)}
      </strong>
      <Link className={primary} href={"/enroll?packageId=" + pkg.id}>
        {t("chooseGroup")}
      </Link>
    </article>
  );
}
export function Packages({
  id,
  groups,
  plan,
}: {
  id?: string;
  groups?: string;
  plan?: string;
}) {
  const { locale } = useLabels();
  const q = useQuery({
    queryKey: ["admissions", "packages", locale],
    queryFn: ({ signal }) => api.packages(signal),
  });
  const pkg = q.data?.find((o) => o.id === id);
  if (!q.data || q.error) return <State q={q} />;
  if (id)
    return pkg &&
      pkg.courseIds.length &&
      new Set(pkg.courseIds).size === pkg.courseIds.length ? (
      <EnrollmentSteps pkg={pkg} groups={groups} plan={plan} />
    ) : (
      <Fail error="missing" />
    );
  return (
    <>
      <State q={q} empty={!q.data.length} />
      <div className={grid}>
        {q.data.map((p) => (
          <PackageCard key={p.id} pkg={p} />
        ))}
      </div>
    </>
  );
}
function Group({
  item: c,
  checked,
  choose,
}: {
  item: AvailableCohort;
  checked: boolean;
  choose: () => void;
}) {
  const { t, dt } = useLabels();
  return (
    <div className={card + (checked ? " border-eleven-mint!" : "")}>
      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <input
          className="mt-1 size-5 shrink-0 accent-eleven-mint"
          type="radio"
          name={"group" + c.courseId}
          checked={checked}
          onChange={choose}
          disabled={c.isFull && !c.canWaitlist}
        />
        <span>
          <strong>
            {c.code}{" "}
            {c.isTrial && (
              <span className="text-eleven-mint"> · {t("trial")}</span>
            )}
          </strong>
          <span className="block">
            {dt(c.startDate)} – {dt(c.endDate)}
          </span>
          <span className="block">
            {[...c.instructors, c.location].filter(Boolean).join(" · ")}
          </span>
          <span className="block text-sm text-eleven-mint">
            {c.isFull
              ? t(c.canWaitlist ? "join" : "full")
              : t("seats") + " " + (c.availableSeats ?? t("unlimited"))}
            {c.capacity != null && " / " + c.capacity}
          </span>
        </span>
      </label>
      {c.schedule.length > 0 && (
        <details>
          <summary className="cursor-pointer py-2">
            {t("schedule")} · {t("cairoTime")}
          </summary>
          {c.schedule.map((s) => (
            <p className={hint} key={s.id}>
              {s.title} · {dt(s.startsAt)} – {dt(s.endsAt)} {s.room}
            </p>
          ))}
        </details>
      )}
    </div>
  );
}
export function EnrollmentSteps({
  courseId,
  pkg,
  groups = "",
  plan = "",
}: {
  courseId?: string;
  pkg?: PublicPackage;
  groups?: string;
  plan?: string;
}) {
  const { t, locale, cash } = useLabels(),
    { user, isLoading, hasRole } = useAuth();
  const { refresh } = useOperation();
  const ids = pkg?.courseIds ?? [courseId!],
    courses = useCourses(pkg ? ids : []);
  const [notes, write] = useState(""),
    [codes, setCodes] = useState<string[]>([]);
  const [chosen, set] = useState(groups.split(",")),
    [planId, pick] = useState(plan),
    [sent, done] = useState<RequestDetail>(),
    [busy, lock] = useState(false);
  const cohorts = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["admissions", "groups", locale, id],
      queryFn: ({ signal }: { signal: AbortSignal }) => api.cohorts(id, signal),
    })),
  });
  const options = cohorts.map(
    (q, i) =>
      q.data?.filter((c) => c.courseId === ids[i] && (!pkg || !c.isTrial)) ??
      [],
  );
  const selected = options.map((list, i) =>
    list.find((c) => c.id === chosen[i] && (!c.isFull || c.canWaitlist)),
  );
  const first = selected[0],
    trial = first?.isTrial,
    full = selected.some((c) => c?.isFull);
  const plans = useQuery({
    queryKey: ["admissions", "plans", locale, ids[0]],
    queryFn: ({ signal }) => api.plans(ids[0], signal),
    enabled: !trial,
  });
  const valid =
    selected.every(Boolean) &&
    new Set(selected.map((c) => c?.id)).size === ids.length &&
    cohorts.every((q) => !q.error) &&
    !!(
      trial ||
      (!plans.error &&
        plans.data?.some((p) => p.id === planId && p.courseId === ids[0]))
    );
  const selectedIds = selected.map((c) => c?.id ?? "");
  const selection = {
    cohortId: selectedIds[0],
    ...(trial ? {} : { planId }),
    ...(pkg
      ? { packageId: pkg.id, additionalCohortIds: selectedIds.slice(1).sort() }
      : {}),
  };
  const params = new URLSearchParams(
    pkg ? { packageId: pkg.id } : { course: ids[0] },
  );
  params.set("groups", selectedIds.join(","));
  if (planId && !trial) params.set("planId", planId);
  const auth = "?redirect=" + encodeURIComponent("/enroll?" + params);
  const names: Record<string, string> = {};
  selected.forEach((c, i) => {
    if (c) {
      names[c.id] = c.code;
      names[c.courseId] = courses[i]?.data?.title ?? c.code;
    }
  });
  if (sent) return <Success value={sent} />;
  return (
    <section id="enrollment" className="mt-8 min-w-0 space-y-6">
      {pkg && (
        <div className={card}>
          <h2 className={heading}>
            {pkg.name} · <span className="text-eleven-amber">{cash(pkg.price, pkg.currency)}</span>
          </h2>
          <p>{pkg.description}</p>
          <p className={hint}>{t("bundleHint")}</p>
        </div>
      )}
      <fieldset className="min-w-0 space-y-5" disabled={busy}>
        <legend className={heading}>1 · {t("chooseGroup")}</legend>
        {cohorts.map((q, i) => (
          <div className="space-y-3" key={ids[i]}>
            {pkg && (
              <>
                <State q={courses[i]} />
                <h3 className="font-bold">
                  {courses[i].data?.title} {i === 0 && " · " + t("billing")}
                </h3>
              </>
            )}
            <State q={q} empty={!options[i].length} />
            <div className={grid}>
              {options[i].map((c) => (
                <Group
                  key={c.id}
                  item={c}
                  checked={c.id === selected[i]?.id}
                  choose={() => {
                    const next = selectedIds.slice();
                    next[i] = c.id;
                    set(next);
                  }}
                />
              ))}
            </div>
          </div>
        ))}
        {!trial && (
          <>
            <h2 className={heading}>2 · {t("planIds")}</h2>
            <State q={plans} empty={!plans.data?.length} />
            <div className={grid}>
              {plans.data?.map((p) => (
                <label
                  className={
                    card + " cursor-pointer has-checked:border-eleven-mint"
                  }
                  key={p.id}
                >
                  <span className={row}>
                    <input
                      className="size-5 accent-eleven-mint"
                      type="radio"
                      name="plan"
                      checked={planId === p.id}
                      onChange={() => pick(p.id)}
                    />
                    <strong>
                      {p.name} · {t("plan" + p.type)}
                    </strong>
                  </span>
                  {!pkg && (
                    <span className="block">
                      {p.discountedPrice != null && (
                        <del>{cash(p.price, p.currency)} </del>
                      )}
                      <strong className="text-eleven-amber">
                        {cash(p.discountedPrice ?? p.price, p.currency)}
                      </strong>
                    </span>
                  )}
                  {p.type === 2 && (
                    <span className={hint}>
                      {t("installment")} × {p.installmentsCount}{" "}
                      {!pkg &&
                        p.installments
                          .map((n) => cash(n, p.currency))
                          .join(" + ")}
                    </span>
                  )}
                </label>
              ))}
            </div>
          </>
        )}
      </fieldset>
      {!isLoading &&
        (!user ? (
          <div className={row}>
            <p>{t("loginHint")}</p>
            <Link className={primary} href={"/login" + auth}>
              {t("login")}
            </Link>
            <Link className={button} href={"/register" + auth}>
              {t("register")}
            </Link>
          </div>
        ) : !hasRole("Student") ? (
          <Fail error="Admission_Student" />
        ) : valid ? (
          <Checkout
            key={JSON.stringify([user.id, selection, full])}
            selection={selection}
            trial={trial}
            full={full}
            names={names}
            initialCodes={codes}
            onCodes={setCodes}
            studentNotes={notes}
            onNotes={write}
            done={(d) => {
              done(d);
              void refresh();
            }}
            lock={lock}
          />
        ) : (
          <p className={hint}>{t("selectHint")}</p>
        ))}
    </section>
  );
}
