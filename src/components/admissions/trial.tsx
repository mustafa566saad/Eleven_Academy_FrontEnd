"use client";
import { useMutation } from "@tanstack/react-query";
import { admissions } from "@/lib/api/admissions";
import { useAuth } from "@/lib/auth/auth-context";
import { PERMISSIONS } from "@/lib/auth/rbac";
import type { AdminCohortDto } from "@/types/admin";
import { useOperation, useLabels, Fail, Confirm, hint } from "./ui";
export function Trial({ group: g }: { group: AdminCohortDto }) {
  const { hasPermission } = useAuth(),
    { t } = useLabels(),
    { refresh } = useOperation();
  const mutation = useMutation({
    mutationFn: () => admissions.trial(g.id, { isTrial: !g.isTrial }),
    onSuccess: () => refresh(),
  });
  return (
    <div className="mt-2 space-y-2" onClick={(e) => e.stopPropagation()}>
      <p className={hint}>
        {t(g.isTrial ? "trial" : "regular")} · {t("red1")} {g.reservedSeats} ·{" "}
        {t("seats")} {g.availableSeats ?? t("unlimited")}
      </p>
      {hasPermission(PERMISSIONS.COHORTS_WRITE) && (
        <Confirm
          disabled={mutation.isPending}
          title={t(g.isTrial ? "stopTrial" : "makeTrial")}
          accept={() => mutation.mutate()}
        >
          <p>
            {g.code} · {t("trialHint")}
          </p>
        </Confirm>
      )}
      <Fail error={mutation.error} />
    </div>
  );
}
