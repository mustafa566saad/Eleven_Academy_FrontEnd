import type { AuthResponseDto, UserDto } from "@/types/auth";

const REFRESH_TOKEN_KEY = "eleven_refresh_token";
const USER_CACHE_KEY = "eleven_user_cache";
const SESSION_COOKIE_NAME = "eleven_has_session";

let inMemoryAccessToken: string | null = null;
let inMemoryExpiresAt: number | null = null;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function setSessionCookie(active: boolean) {
  if (!isBrowser()) return;
  if (active) {
    document.cookie = `${SESSION_COOKIE_NAME}=1; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`;
  } else {
    document.cookie = `${SESSION_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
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
    inMemoryExpiresAt = auth.expiresAt ? Date.parse(auth.expiresAt) : null;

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
      } catch {
        // ignore
      }
      setSessionCookie(false);
    }
  },
};
