"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { catalog } from "@/lib/api/admissions";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS as P } from "@/lib/auth/rbac";
import type { PagedResult } from "@/types/api";
import {
  Input,
  State,
  Pager,
  button,
  row,
  useLabels,
  useDelayed,
  hint,
} from "./ui";
const lookups = {
  courseIds: ["courses", P.COURSES_READ],
  cohortIds: ["cohorts", P.COHORTS_READ],
  planIds: ["pricing/plans", P.PRICING_READ],
  packageIds: ["pricing/packages", P.PRICING_READ],
  eligibleStudentIds: ["users", P.USERS_READ],
};
type Kind = keyof typeof lookups;
type Option = {
  id: string;
  code?: string;
  name?: string;
  slug?: string;
  translations?: { languageCode: string; title?: string; name?: string }[];
  firstName?: string;
  lastName?: string;
  email?: string;
  availableSeats?: number | null;
  reservedSeats?: number;
  startDate?: string;
  isTrial?: boolean;
  courseId?: string;
  price?: number;
};
export function Picker({
  kind,
  ids,
  onChange,
  single,
  label,
  disabledIds = [],
  courseId,
  onPick,
}: {
  kind: Kind;
  ids: string[];
  onChange: (ids: string[]) => void;
  single?: boolean;
  label?: string;
  disabledIds?: string[];
  courseId?: string;
  onPick?: (option?: Option) => void;
}) {
  const { t, locale, dt, cash } = useLabels(),
    { hasPermission, user } = useAuth(),
    [path, perm] = lookups[kind],
    allowed = hasPermission(perm);
  const [search, set] = useState(""),
    [page, go] = useState(1),
    [known, remember] = useState<Record<string, string>>({});
  const student = kind === "eligibleStudentIds",
    term = useDelayed(search.trim()),
    url = "/admin/" + path;
  const users = useQuery({
    queryKey: ["admissions", user?.id, path, term, page],
    queryFn: ({ signal }) =>
      apiClient.get<PagedResult<Option>>(url, {
        params: { role: "Student", search: term, page, pageSize: 8 },
        signal,
      }),
    enabled: allowed && student,
  });
  const options = useQuery({
    queryKey: ["admissions", user?.id, path, locale, courseId],
    queryFn: ({ signal }) =>
      catalog<Option>(url, signal, false, courseId ? { courseId } : {}),
    enabled: allowed && !student,
    staleTime: 60000,
  });
  function title(o: Option) {
    const tr =
      o.translations?.find((x) => x.languageCode === locale) ??
      o.translations?.[0];
    return student
      ? [o.firstName, o.lastName, o.email].join(" ")
      : [
          tr?.title || tr?.name || o.name || o.code || o.slug || o.id,
          o.startDate && dt(o.startDate),
          o.price != null && cash(o.price),
          o.isTrial && t("trial"),
        ]
          .filter(Boolean)
          .join(" · ");
  }
  const all = student ? (users.data?.items ?? []) : (options.data ?? []);
  const filtered = student
    ? all
    : all.filter((o) => title(o).toLowerCase().includes(term.toLowerCase()));
  const data = student
    ? users.data
    : {
        items: filtered.slice((page - 1) * 8, page * 8),
        page,
        totalPages: Math.ceil(filtered.length / 8),
        totalCount: filtered.length,
        pageSize: 8,
        hasNextPage: page * 8 < filtered.length,
        hasPreviousPage: page > 1,
      };
  const name = label || t(kind);
  return (
    <fieldset className="min-w-0 space-y-2 rounded-xl border border-border p-3">
      <legend className="px-1 font-medium">{name}</legend>
      <div className={row}>
        {ids.map((id) => {
          const option = all.find((o) => o.id === id);
          const text = option ? title(option) : known[id] || id;
          return (
            <button
              type="button"
              className={button + " text-eleven-mint"}
              key={id}
              aria-label={t("remove") + " " + text}
              onClick={() => {
                onChange(ids.filter((i) => i !== id));
                onPick?.();
              }}
            >
              {text} ×
            </button>
          );
        })}
      </div>
      {allowed ? (
        <details open={!single || !ids.length}>
          <summary className="cursor-pointer py-2">{t("choose")}</summary>
          <Input
            label={t("search") + " · " + name}
            type="search"
            value={search}
            onChange={(e) => {
              set(e.target.value);
              go(1);
            }}
          />
          <State q={student ? users : options} empty={!data?.items.length} />
          <div className="my-2 max-h-48 overflow-y-auto">
            {data?.items.map((o) => (
              <button
                key={o.id}
                type="button"
                className="block min-h-11 w-full border-b border-border p-2 text-start text-sm hover:bg-muted aria-pressed:text-eleven-mint disabled:opacity-50"
                aria-pressed={ids.includes(o.id)}
                disabled={disabledIds.includes(o.id) || ids.includes(o.id)}
                onClick={() => {
                  remember({ ...known, [o.id]: title(o) });
                  onChange(single ? [o.id] : [...ids, o.id]);
                  onPick?.(o);
                }}
              >
                {title(o)}
                {o.availableSeats !== undefined && (
                  <span className={hint}>
                    {" "}
                    · {t("seats")} {o.availableSeats ?? t("unlimited")}
                  </span>
                )}
              </button>
            ))}
          </div>
          {(data?.totalPages ?? 0) > 1 && <Pager data={data} set={go} />}
        </details>
      ) : (
        <p>{t("denied")}</p>
      )}
    </fieldset>
  );
}
