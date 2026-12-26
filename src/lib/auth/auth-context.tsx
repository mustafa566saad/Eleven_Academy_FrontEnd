"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useCooldown } from "@/components/auth/cooldown";
import { Button } from "@/components/ui/button";
import { isRateLimited } from "@/lib/api/errors";
import { useRouter } from "@/i18n/navigation";
import {
  apiClient,
  refreshAccessToken,
  setSessionRefreshHandler,
  setApiClientLocale,
  setSessionExpiredHandler,
} from "@/lib/api/client";
import { tokenStore } from "@/lib/auth/token-store";
import {
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  hasRole,
  type PermissionCode,
} from "@/lib/auth/rbac";
import type {
  AuthResponseDto,
  GoogleLoginRequest,
  LoginRequest,
  RegisterRequest,
  UserDto,
} from "@/types/auth";

interface AuthContextValue {
  user: UserDto | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  sessionPaused: boolean;
  login: (payload: LoginRequest) => Promise<AuthResponseDto>;
  loginWithGoogle: (payload: GoogleLoginRequest) => Promise<AuthResponseDto>;
  register: (payload: RegisterRequest) => Promise<AuthResponseDto>;
  logout: () => Promise<void>;
  hasPermission: (permission: PermissionCode) => boolean;
  hasAnyPermission: (permissions: PermissionCode[]) => boolean;
  hasAllPermissions: (permissions: PermissionCode[]) => boolean;
  hasRole: (role: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function SessionNotice() {
  const { user, sessionPaused, logout } = useAuth();
  const cooldown = useCooldown("refresh");
  const t = useTranslations();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!user && !sessionPaused) return null;

  async function retry() {
    setPending(true);
    setFailed(false);
    try {
      if (!(await refreshAccessToken())) setFailed(true);
    } catch (error) {
      if (!isRateLimited(error)) setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-lg">
      {cooldown.warning}
      {sessionPaused && (
        <div className="flex flex-wrap items-center justify-center gap-3 p-4">
          {failed && <p role="alert">{t("common.error")}</p>}
          <Button variant="mint" disabled={pending || cooldown.blocked} onClick={retry}>
            {cooldown.label ?? t(pending ? "common.loading" : "auth.rateLimit.retrySession")}
          </Button>
          <Button variant="outline" disabled={pending} onClick={logout}>{t("nav.logout")}</Button>
        </div>
      )}
    </div>
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const locale = useLocale() as "ar" | "en";
  const router = useRouter();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<UserDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [paused, setPaused] = useState(false);
  const sessionPaused = paused && !user;
  const loggingOut = useRef(false);
  const prevLocaleRef = useRef<"ar" | "en">(locale);

  // Sync apiClient locale synchronously before child queries mount
  setApiClientLocale(locale);

  useEffect(() => {
    setApiClientLocale(locale);
    if (prevLocaleRef.current !== locale) {
      prevLocaleRef.current = locale;
      void queryClient.invalidateQueries();
    }
  }, [locale, queryClient]);

  useEffect(() => {
    setSessionRefreshHandler((next) => {
      setPaused(false);
      setUser(next);
    });
    setSessionExpiredHandler(() => {
      setPaused(false);
      queryClient.clear();
      setUser(null);
      router.replace("/login");
    });

    function handleStorageSync(event: StorageEvent) {
      if (
        (event.key === "eleven_user_cache" && !event.newValue) ||
        event.key === null
      ) {
        tokenStore.clearSession();
        setPaused(false);
        queryClient.clear();
        setUser(null);
        router.replace("/login");
      }
    }
    window.addEventListener("storage", handleStorageSync);

    let active = true;
    async function hydrateSession() {
      if (!tokenStore.hasSession()) {
        tokenStore.clearSession();
        if (active) {
          setUser(null);
          setIsLoading(false);
        }
        return;
      }

      try {
        const refreshed = await refreshAccessToken();
        if (active) setUser(refreshed?.user ?? null);
      } catch (error) {
        if (active && isRateLimited(error) && tokenStore.hasSession()) setPaused(true);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void hydrateSession();

    return () => {
      active = false;
      setSessionExpiredHandler(null);
      setSessionRefreshHandler(null);
      window.removeEventListener("storage", handleStorageSync);
    };
  }, [router, queryClient]);

  const login = useCallback(
    async (payload: LoginRequest) => {
      const res = await apiClient.post<AuthResponseDto>(
        "/Auth/login",
        payload,
        { skipAuth: true },
      );
      queryClient.clear();
      tokenStore.setSession(res);
      setUser(res.user);
      return res;
    },
    [queryClient],
  );

  const loginWithGoogle = useCallback(
    async (payload: GoogleLoginRequest) => {
      const res = await apiClient.post<AuthResponseDto>(
        "/Auth/google",
        payload,
        { skipAuth: true },
      );
      queryClient.clear();
      tokenStore.setSession(res);
      setUser(res.user);
      return res;
    },
    [queryClient],
  );

  const register = useCallback(
    async (payload: RegisterRequest) => {
      const res = await apiClient.post<AuthResponseDto>(
        "/Auth/register",
        payload,
        { skipAuth: true },
      );
      queryClient.clear();
      tokenStore.setSession(res);
      setUser(res.user);
      return res;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    if (loggingOut.current) return;
    loggingOut.current = true;
    try {
      if (tokenStore.hasSession()) {
        await apiClient.post(
          "/Auth/logout",
          {},
          { responseType: "void", skipAuth: true },
        );
      }
    } catch {
      // Clear local session regardless of network errors
    } finally {
      loggingOut.current = false;
      setPaused(false);
      tokenStore.clearSession();
      queryClient.clear();
      setUser(null);
      router.replace("/login");
    }
  }, [router, queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      sessionPaused,
      login,
      loginWithGoogle,
      register,
      logout,
      hasPermission: (p) => hasPermission(user, p),
      hasAnyPermission: (ps) => hasAnyPermission(user, ps),
      hasAllPermissions: (ps) => hasAllPermissions(user, ps),
      hasRole: (r) => hasRole(user, r),
    }),
    [user, isLoading, sessionPaused, login, loginWithGoogle, register, logout],
  );

  return (
    <AuthContext.Provider value={value}>
      <SessionNotice />
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
