"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { AlertCircle } from "lucide-react";
import {
  cooldownExpiry,
  cooldownSeconds,
  formatCountdown,
  subscribeCooldown,
  type AuthPolicy,
} from "@/lib/auth/rate-limit";

const messages = {
  login: "login",
  refresh: "refresh",
  "forgot-password": "forgotPassword",
  "email-confirmation": "emailConfirmation",
  resend: "emailConfirmation",
  "auth-general": "general",
} as const;

function Warning({ policy, seconds }: { policy: AuthPolicy; seconds: number }) {
  const t = useTranslations("auth.rateLimit");
  // Only change the live region on entry and completion, never on each tick.
  const [initial, setInitial] = useState<number | null>(null);
  if (Boolean(initial) !== Boolean(seconds)) setInitial(seconds);
  const message = t(messages[policy]);
  return (
    <>
      <span role="status" aria-atomic="true" className="sr-only">
        {initial === null ? null : initial
          ? <>{message} {t.rich("retryAfter", timeValues(initial))}</>
          : t("availableAgain")}
      </span>
      {seconds > 0 && (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-400/40 bg-amber-400/10 p-4 text-start text-sm text-amber-100">
          <AlertCircle aria-hidden className="mt-0.5 size-5 shrink-0 text-eleven-amber" />
          <div>
            <p className="font-semibold">{message}</p>
            <p>{t.rich("retryAfter", timeValues(seconds))}</p>
          </div>
        </div>
      )}
    </>
  );
}

function timeValues(seconds: number) {
  return {
    time: formatCountdown(seconds),
    clock: (value: React.ReactNode) => <bdi dir="ltr" className="inline-block font-mono tabular-nums">{value}</bdi>,
  };
}

export function useCooldown(policy: AuthPolicy) {
  const seconds = useSyncExternalStore(subscribeCooldown, () => cooldownSeconds(policy), () => 0);
  const t = useTranslations("auth.rateLimit");
  const pending = useRef(false);
  const blocked = seconds > 0;

  function guard(submit: (event: FormEvent<HTMLFormElement>) => Promise<void>) {
    return async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (pending.current || cooldownExpiry(policy)) return;
      pending.current = true;
      try {
        await submit(event);
      } finally {
        pending.current = false;
      }
    };
  }

  return {
    blocked,
    guard,
    warning: <Warning policy={policy} seconds={seconds} />,
    label: blocked ? (
      <span className="text-sm">{t.rich("retryButton", timeValues(seconds))}</span>
    ) : null,
  };
}
