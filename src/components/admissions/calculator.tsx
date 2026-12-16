"use client";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS as P } from "@/lib/auth/rbac";
import { admissions as api } from "@/lib/api/admissions";
import { createAdminEnrollment } from "@/lib/api/endpoints/admin";
import { codesOf } from "@/lib/admissions/domain";
import { Picker } from "./picker";
import {
  Input,
  State,
  Fail,
  Summary,
  useLabels,
  useOperation,
  card,
  heading,
  button,
  row,
  grid,
  hint,
  Confirm,
} from "./ui";
export default function Calculator({ done }: { done?: () => void }) {
  const { user, hasPermission } = useAuth(),
    { t } = useLabels(),
    { refresh } = useOperation();
  const [student, studentSet] = useState<string[]>([]),
    [cohort, cohortSet] = useState<string[]>([]),
    [plan, planSet] = useState<string[]>([]),
    [pkg, pkgSet] = useState<string[]>([]),
    [others, othersSet] = useState<string[]>([]);
  const [course, setCourse] = useState<string>(),
    [availability, seats] = useState<number | null>(),
    [draft, setDraft] = useState(""),
    [codes, setCodes] = useState<string[]>([]);
  const [due, setDue] = useState(""),
    [notes, setNotes] = useState("");
  const body = {
    planId: plan[0],
    cohortId: cohort[0],
    studentId: student[0],
    couponCodes: codes,
    packageId: pkg[0],
    additionalCohortIds: pkg.length ? others.slice().sort() : undefined,
  };
  const ready =
    !!plan.length && (!done || (!!student.length && !!cohort.length));
  const read = hasPermission(P.PRICING_READ);
  const q = useQuery({
    queryKey: ["admissions", user?.id, "calculate", body],
    queryFn: ({ signal }) => api.calculate(body, signal),
    enabled: ready && read,
    retry: false,
  });
  const submit = useMutation({
    mutationFn: () =>
      createAdminEnrollment({
        studentId: student[0],
        cohortId: cohort[0],
        planId: plan[0],
        couponCodes: codes,
        firstDueDate: due || null,
        notes: notes.trim() || null,
      }),
    retry: false,
    onSuccess: () => {
      void refresh();
      done?.();
    },
  });
  const changed = JSON.stringify(codesOf(draft)) !== JSON.stringify(codes);
  return (
    <section className={card}>
      <h2 className={heading}>{t(done ? "direct" : "calculator")}</h2>
      <fieldset disabled={submit.isPending} className="min-w-0 space-y-4">
        <div className={grid}>
          <Picker
            kind="eligibleStudentIds"
            single
            ids={student}
            onChange={studentSet}
          />
          <Picker
            kind="cohortIds"
            single
            ids={cohort}
            onChange={(ids) => {
              cohortSet(ids);
              planSet([]);
              othersSet([]);
            }}
            onPick={(o) => {
              setCourse(o?.courseId);
              seats(o?.availableSeats);
            }}
          />
          <Picker
            kind="planIds"
            single
            ids={plan}
            courseId={course}
            onChange={planSet}
          />
          {!done && (
            <Picker kind="packageIds" single ids={pkg} onChange={pkgSet} />
          )}
          {pkg.length > 0 && (
            <Picker
              kind="cohortIds"
              label={t("extra")}
              ids={others}
              disabledIds={cohort}
              onChange={othersSet}
            />
          )}
        </div>
        {availability !== undefined && (
          <p>
            {t("seats")} {availability ?? t("unlimited")}
          </p>
        )}
        <form
          className={row}
          onSubmit={(e) => {
            e.preventDefault();
            if (changed) setCodes(codesOf(draft));
            else if (ready) void q.refetch();
          }}
        >
          <Input
            label={t("codes")}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button disabled={!ready || !read || q.isFetching} className={button}>
            {t("calculate")}
          </button>
        </form>
        {ready && read && !changed && (
          <>
            <State q={q} />
            {q.data && !q.error && <Summary quote={q.data} />}
          </>
        )}
        {done && (
          <>
            <div className={grid}>
              <Input
                label={t("dueDate")}
                type="date"
                value={due}
                onChange={(e) => setDue(e.target.value)}
              />
              <Input
                label={t("notes")}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <p className={hint}>{t("directHint")}</p>
            <Fail error={submit.error} />
            <Confirm
              title={t("direct")}
              disabled={
                !ready ||
                changed ||
                availability === 0 ||
                submit.isPending ||
                (read && (!q.data || !!q.error || q.isFetching))
              }
              accept={() => submit.mutate()}
            >
              <p>{t("directHint")}</p>
              {q.data && <Summary quote={q.data} />}
            </Confirm>
          </>
        )}
      </fieldset>
    </section>
  );
}
