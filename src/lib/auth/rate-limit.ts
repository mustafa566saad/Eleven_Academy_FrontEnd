const policies = ["login", "refresh", "forgot-password", "email-confirmation", "resend", "auth-general"] as const;
export type AuthPolicy = (typeof policies)[number];

export function authPolicy(path: string): AuthPolicy | undefined {
  const pathname = new URL(path, "https://local.invalid").pathname.toLowerCase().replace(/\/+$/, "");
  const action = /^(?:\/(?:api\/v1\/)?auth|\/api\/session)\/([^/]+)$/.exec(pathname)?.[1];
  switch (action) {
    case undefined: return undefined;
    case "login":
    case "refresh":
    case "forgot-password": return action;
    case "confirm-email":
    case "resend-confirmation": return "email-confirmation";
    default: return "auth-general";
  }
}

const maxTimestamp = 8_640_000_000_000_000;

export function retryExpiration(header: string | null, now = Date.now()): number {
  const value = header?.trim() ?? "";
  if (/^\d+$/.test(value)) {
    const end = now + Number(value) * 1000;
    if (end <= maxTimestamp) return end;
  } else {
    // Date.parse also accepts invalid delays like "-1" and "1.5" as calendar dates.
    const date = new Date(value);
    if (Number.isFinite(date.getTime()) && date.toUTCString().toLowerCase() === value.toLowerCase()) {
      return Math.max(now, date.getTime());
    }
  }
  return now + 60_000;
}

export function formatCountdown(seconds: number) {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.ceil(seconds)) : 0;
  const digits = (n: number) => String(n).padStart(2, "0");
  return digits(Math.floor(safe / 60)) + ":" + digits(safe % 60);
}

const prefix = "eleven:rate-limit:";
const expirations = new Map<AuthPolicy, number>();
const snapshots = new Map<AuthPolicy, number>();
const listeners = new Set<() => void>();
let timer: number | undefined;

// A resend delay must never block the verification link itself.
export function startResendCooldown() {
  cooldownExpiry("resend", Date.now() + 60_000);
}

// Read before writes and before sending requests, even if a storage event is still queued.
function reconcile(policy: AuthPolicy, incoming = 0) {
  const key = prefix + policy;
  const now = Date.now();
  let end = Math.max(expirations.get(policy) ?? 0, incoming);
  try {
    const raw = window.localStorage.getItem(key);
    const saved = Number(raw);
    if (raw && /^\d+$/.test(raw) && saved <= maxTimestamp) end = Math.max(end, saved);
    if (end > now) {
      if (raw !== String(end)) window.localStorage.setItem(key, String(end));
    } else if (raw !== null) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Storage can be denied or full. Keep using this tab's in-memory expiration.
  }
  if (end > now) expirations.set(policy, end);
  else expirations.delete(policy);
  return end > now ? end : 0;
}

// One clock for all consumers. Align ticks to actual second boundaries after tab suspension.
function tick() {
  window.clearTimeout(timer);
  let delay = Infinity;
  const now = Date.now();
  snapshots.clear();
  for (const [policy, end] of expirations) {
    const ms = (end <= now ? reconcile(policy) : end) - now;
    if (ms <= 0) continue;
    snapshots.set(policy, Math.ceil(ms / 1000));
    delay = Math.min(delay, (ms - 1) % 1000 + 1);
  }
  if (listeners.size && Number.isFinite(delay)) timer = window.setTimeout(tick, delay);
  listeners.forEach((notify) => notify());
}

function restore() {
  for (const policy of policies) reconcile(policy);
  tick();
}

function sync(event: StorageEvent) {
  if (!event.key || event.key.startsWith(prefix)) restore();
}

export function subscribeCooldown(notify: () => void) {
  listeners.add(notify);
  if (listeners.size === 1) {
    window.addEventListener("storage", sync);
    document.addEventListener("visibilitychange", restore);
    restore();
  }
  return () => {
    listeners.delete(notify);
    if (!listeners.size) {
      window.clearTimeout(timer);
      window.removeEventListener("storage", sync);
      document.removeEventListener("visibilitychange", restore);
    }
  };
}

export function cooldownSeconds(policy: AuthPolicy) {
  return snapshots.get(policy) ?? 0;
}

export function cooldownExpiry(policy: AuthPolicy, incoming = 0) {
  if (typeof window === "undefined") return 0;
  const previous = expirations.get(policy);
  const end = reconcile(policy, incoming);
  if (previous !== expirations.get(policy)) tick();
  return end;
}
