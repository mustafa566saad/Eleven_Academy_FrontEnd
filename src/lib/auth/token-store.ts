import type { AuthResponseDto, UserDto } from "@/types/auth";

const REFRESH_TOKEN_KEY = "eleven_refresh_token";
const USER_CACHE_KEY = "eleven_user_cache";
const RECENT_COHORTS_KEY = "eleven_recent_instructor_cohorts";
const SESSION_COOKIE_NAME = "eleven_has_session";

let inMemoryAccessToken: string | null = null;
let inMemoryExpiresAt: number | null = null;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function normalizeUtcTimestamp(iso: string): string {
  const trimmed = iso.trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(trimmed)) {
    return `${trimmed}Z`;
  }
  return trimmed;
}

function setSessionCookie(active: boolean) {
  if (!isBrowser()) return;
  const secureAttr = window.location.protocol === "https:" ? "; Secure" : "";
  if (active) {
    document.cookie = `${SESSION_COOKIE_NAME}=1; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax${secureAttr}`;
  } else {
    document.cookie = `${SESSION_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax${secureAttr}`;
  }
}

export const tokenStore = {
  getAccessToken(): string | null {
    return inMemoryAccessToken;
  },

  isAccessTokenExpiringSoon(bufferMs = 30_000): boolean {
    if (!inMemoryAccessToken || !inMemoryExpiresAt) return true;
    return Date.now() + bufferMs >= inMemoryExpiresAt;
  },

  getRefreshToken(): string | null {
    if (!isBrowser()) return null;
    try {
      return window.localStorage.getItem(REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  },

  getCachedUser(): UserDto | null {
    if (!isBrowser()) return null;
    try {
      const raw = window.localStorage.getItem(USER_CACHE_KEY);
      return raw ? (JSON.parse(raw) as UserDto) : null;
    } catch {
      return null;
    }
  },

  setSession(auth: AuthResponseDto): void {
    inMemoryAccessToken = auth.accessToken;
    inMemoryExpiresAt = auth.expiresAt
      ? Date.parse(normalizeUtcTimestamp(auth.expiresAt))
      : null;

    if (isBrowser()) {
      try {
        window.localStorage.setItem(REFRESH_TOKEN_KEY, auth.refreshToken);
        window.localStorage.setItem(USER_CACHE_KEY, JSON.stringify(auth.user));
      } catch {
        // storage unavailable
      }
      setSessionCookie(true);
    }
  },

  clearSession(): void {
    inMemoryAccessToken = null;
    inMemoryExpiresAt = null;

    if (isBrowser()) {
      try {
        window.localStorage.removeItem(REFRESH_TOKEN_KEY);
        window.localStorage.removeItem(USER_CACHE_KEY);
        window.localStorage.removeItem(RECENT_COHORTS_KEY);
      } catch {
        // ignore
      }
      setSessionCookie(false);
    }
  },
};
