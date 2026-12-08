"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import {
  apiClient,
  refreshAccessToken,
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
  LoginRequest,
  RegisterRequest,
  UserDto,
} from "@/types/auth";

interface AuthContextValue {
  user: UserDto | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginRequest) => Promise<AuthResponseDto>;
  register: (payload: RegisterRequest) => Promise<AuthResponseDto>;
  logout: () => Promise<void>;
  hasPermission: (permission: PermissionCode) => boolean;
  hasAnyPermission: (permissions: PermissionCode[]) => boolean;
  hasAllPermissions: (permissions: PermissionCode[]) => boolean;
  hasRole: (role: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const locale = useLocale() as "ar" | "en";
  const router = useRouter();
  const [user, setUser] = useState<UserDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setApiClientLocale(locale);
  }, [locale]);

  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null);
      router.replace("/login");
    });

    let active = true;
    async function hydrateSession() {
      const cached = tokenStore.getCachedUser();
      const hasRefresh = Boolean(tokenStore.getRefreshToken());

      if (!hasRefresh) {
        if (active) {
          setUser(null);
          setIsLoading(false);
        }
        return;
      }

      if (cached && active) {
        setUser(cached);
      }

      const refreshed = await refreshAccessToken();
      if (active) {
        setUser(refreshed?.user ?? null);
        setIsLoading(false);
      }
    }

    void hydrateSession();

    return () => {
      active = false;
      setSessionExpiredHandler(null);
    };
  }, [router]);

  const login = useCallback(async (payload: LoginRequest) => {
    const res = await apiClient.post<AuthResponseDto>("/Auth/login", payload, {
      skipAuth: true,
    });
    tokenStore.setSession(res);
    setUser(res.user);
    return res;
  }, []);

  const register = useCallback(async (payload: RegisterRequest) => {
    const res = await apiClient.post<AuthResponseDto>(
      "/Auth/register",
      payload,
      { skipAuth: true }
    );
    tokenStore.setSession(res);
    setUser(res.user);
    return res;
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = tokenStore.getRefreshToken();
    try {
      if (refreshToken) {
        await apiClient.post(
          "/Auth/logout",
          { refreshToken },
          { responseType: "void" }
        );
      }
    } catch {
      // Clear local session regardless of network errors
    } finally {
      tokenStore.clearSession();
      setUser(null);
      router.replace("/login");
    }
  }, [router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
      hasPermission: (p) => hasPermission(user, p),
      hasAnyPermission: (ps) => hasAnyPermission(user, ps),
      hasAllPermissions: (ps) => hasAllPermissions(user, ps),
      hasRole: (r) => hasRole(user, r),
    }),
    [user, isLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
