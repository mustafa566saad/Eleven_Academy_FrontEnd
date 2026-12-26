import type { AuthResponseDto } from "@/types/auth";
import { ApiRequestError, isRateLimited, parseProblemDetails } from "./errors";
import { authPolicy, cooldownExpiry } from "@/lib/auth/rate-limit";
import { tokenStore } from "@/lib/auth/token-store";

const RAW_BASE_URL =
  process.env.BACKEND_API_URL?.replace(/\/+$/, "") ||
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
  "https://elevenacademy.runasp.net";

export const API_BASE_URL = RAW_BASE_URL;
export const API_V1_PREFIX = `${API_BASE_URL}/api/v1`;

function getEffectiveApiPrefix(): string {
  // In the browser, route through Next.js same-origin rewrite (/api/v1/*)
  // to avoid CORS and HTTPS->HTTP mixed-content blocks.
  if (typeof window !== "undefined") {
    return `${window.location.origin}/api/v1`;
  }
  return API_V1_PREFIX;
}

let currentClientLocale: "ar" | "en" = "ar";
let onSessionExpiredCallback: (() => void) | null = null;
let onSessionRefresh: ((user: AuthResponseDto["user"]) => void) | null = null;
export function setSessionRefreshHandler(handler: typeof onSessionRefresh) {
  onSessionRefresh = handler;
}
let refreshPromise: Promise<AuthResponseDto | null> | null = null;

export function setApiClientLocale(locale: "ar" | "en"): void {
  currentClientLocale = locale;
}

export function setSessionExpiredHandler(handler: (() => void) | null): void {
  onSessionExpiredCallback = handler;
}

export function buildFileUrl(
  keyOrUrl: string | null | undefined,
): string | null {
  if (!keyOrUrl) return null;
  if (/^https?:\/\//i.test(keyOrUrl)) return keyOrUrl;
  // Always return same-origin relative /api/v1/files/... path on both SSR and client
  // to avoid React hydration mismatches and leverage Next.js rewrites.
  if (keyOrUrl.startsWith("/api/")) {
    return keyOrUrl;
  }
  const cleanKey = keyOrUrl.replace(/^\/+/, "");
  return `/api/v1/files/${cleanKey}`;
}

function buildUrl(
  path: string,
  params?: Record<string, string | number | boolean | undefined | null>,
  locale?: "ar" | "en",
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const session = /^\/Auth\/(login|register|google|logout|refresh)$/.exec(normalizedPath);
  const url = session && typeof window !== "undefined"
    ? new URL("/api/session/" + session[1], window.location.origin)
    : new URL(getEffectiveApiPrefix() + normalizedPath);

  const resolvedLocale = locale ?? currentClientLocale;
  url.searchParams.set("lang", resolvedLocale);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

/**
 * Single-flight queued refresh (with cross-tab Web Locks coordination when available):
 * concurrent 401 responses await the same POST /api/session/refresh call so rotating
 * refresh tokens are never reused twice across tabs.
 */
async function performRefreshRequest(signal: AbortSignal): Promise<AuthResponseDto | null> {
  if (!tokenStore.hasSession()) {
    tokenStore.clearSession();
    onSessionExpiredCallback?.();
    return null;
  }

  try {
    // Check the cooldown inside the lock too, in case another tab just received 429.
    const data = await apiClient.post<AuthResponseDto>("/Auth/refresh", {}, {
      skipAuth: true,
      signal,
    });
    if (!tokenStore.hasSession()) return null;
    tokenStore.setSession(data);
    onSessionRefresh?.(data.user);
    return data;
  } catch (error) {
    if (isRateLimited(error)) throw error;
    // Only wipe session on explicit auth rejections, not transient 5xx outages
    if (error instanceof ApiRequestError && [400, 401, 403].includes(error.status)) {
      tokenStore.clearSession();
      onSessionExpiredCallback?.();
    }
    return null;
  }
}

export async function refreshAccessToken(): Promise<AuthResponseDto | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const signal = AbortSignal.timeout(20_000);
      if (
        typeof navigator !== "undefined" &&
        "locks" in navigator &&
        typeof navigator.locks?.request === "function"
      ) {
        return await navigator.locks.request("eleven_auth_refresh", { signal }, () =>
          performRefreshRequest(signal),
        );
      }
      return await performRefreshRequest(signal);
    } catch (error) {
      if (isRateLimited(error)) throw error;
      return null;
    }
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

export interface ApiRequestOptions extends Omit<
  RequestInit,
  "body" | "headers"
> {
  params?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  onUploadProgress?: (percent: number) => void;
  headers?: Record<string, string>;
  locale?: "ar" | "en";
  /** Skip attaching Bearer token & 401 refresh retry (e.g. public/auth endpoints) */
  skipAuth?: boolean;
  /** Return raw Blob instead of JSON */
  responseType?: "json" | "text" | "blob" | "void";
}

async function executeFetch(
  url: string,
  options: ApiRequestOptions,
  accessToken: string | null,
): Promise<Response> {
  const { body, headers: customHeaders, locale, skipAuth, onUploadProgress, ...rest } = options;
  const resolvedLocale = locale ?? currentClientLocale;

  const headers = new Headers(customHeaders);
  headers.set("Accept-Language", resolvedLocale);

  if (!skipAuth && accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  let serializedBody: BodyInit | undefined;
  if (body instanceof FormData) {
    // Let the browser set the multipart/form-data boundary automatically
    headers.delete("Content-Type");
    if (onUploadProgress) {
      // XHR exposes upload progress. Keep response parsing and auth retries in apiFetch.
      return new Promise<Response>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open(rest.method ?? "POST", url);
        headers.forEach((value, key) => xhr.setRequestHeader(key, value));
        xhr.withCredentials = rest.credentials === "include";
        onUploadProgress(0);
        xhr.upload.onprogress = ({ loaded, total }) => {
          if (total) onUploadProgress(Math.floor((loaded / total) * 100));
        };
        xhr.upload.onload = () => onUploadProgress(100);
        xhr.onerror = () => reject(new TypeError("Failed to fetch"));
        xhr.onabort = () => reject(new DOMException("Upload aborted", "AbortError"));
        xhr.onload = () => {
          resolve(new Response([204, 205, 304].includes(xhr.status) ? null : xhr.responseText, {
            status: xhr.status,
            statusText: xhr.statusText,
            headers: {
              "Content-Type": xhr.getResponseHeader("Content-Type") ?? "",
              "Retry-After": xhr.getResponseHeader("Retry-After") ?? "",
            },
          }));
        };
        xhr.send(body);
      });
    }
    serializedBody = body;
  } else if (body !== undefined && body !== null) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    serializedBody = typeof body === "string" ? body : JSON.stringify(body);
  }

  return fetch(url, {
    ...rest,
    headers,
    body: serializedBody,
  });
}

export async function apiFetch<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const url = buildUrl(path, options.params, options.locale);
  const policy = authPolicy(path);
  if (policy) {
    const retryAt = cooldownExpiry(policy);
    if (retryAt && path === "/Auth/logout") {
      // The same-origin route still needs to expire the HttpOnly cookie.
      options = { ...options, headers: { ...options.headers, "X-Local-Logout": "1" } };
    } else if (retryAt) {
      throw new ApiRequestError(429, { status: 429 }, retryAt, policy);
    }
  }
  const protectedRequest = !options.skipAuth && !policy && typeof window !== "undefined";
  let accessToken = options.skipAuth ? null : tokenStore.getAccessToken();
  const needsRefresh = protectedRequest && !accessToken && tokenStore.hasSession();
  if (needsRefresh) {
    await refreshAccessToken();
    accessToken = tokenStore.getAccessToken();
    if (!accessToken) throw new ApiRequestError(401, { status: 401 });
  }

  let response = await executeFetch(url, options, accessToken);

  // On 401, attempt a single queued refresh and retry once
  if (response.status === 401 && protectedRequest && !needsRefresh) {
    // A delayed 401 may belong to a token already replaced by another request.
    const current = tokenStore.getAccessToken();
    const fresh = current && current !== accessToken
      ? current
      : (await refreshAccessToken()) && tokenStore.getAccessToken();
    if (fresh && ["GET", "HEAD", "OPTIONS"].includes((options.method ?? "GET").toUpperCase())) {
      response = await executeFetch(url, options, fresh);
    }
  }

  if (!response.ok) {
    throw await parseProblemDetails(response, policy);
  }

  // An upstream redirect can return a successful HTML page instead of an
  // API response. Never interpret it as a DTO or a successful mutation.
  if (
    response.headers.get("content-type")?.includes("text/html") &&
    options.responseType !== "text" &&
    options.responseType !== "blob"
  ) {
    throw new ApiRequestError(502, { status: 502, title: "Service.Unavailable" });
  }

  if (response.status === 204 || options.responseType === "void") {
    return undefined as T;
  }

  if (options.responseType === "blob") {
    return (await response.blob()) as T;
  }

  if (options.responseType === "text") {
    return (await response.text()) as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return (await response.json()) as T;
  }

  return (await response.text()) as T;
}

export const apiClient = {
  get<T>(path: string, options?: Omit<ApiRequestOptions, "method" | "body">) {
    return apiFetch<T>(path, { ...options, method: "GET" });
  },
  post<T>(
    path: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) {
    return apiFetch<T>(path, { ...options, method: "POST", body });
  },
  put<T>(
    path: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) {
    return apiFetch<T>(path, { ...options, method: "PUT", body });
  },
  patch<T>(
    path: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) {
    return apiFetch<T>(path, { ...options, method: "PATCH", body });
  },
  delete<T = void>(
    path: string,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) {
    return apiFetch<T>(path, { ...options, method: "DELETE" });
  },
  upload<T>(
    path: string,
    formData: FormData,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) {
    return apiFetch<T>(path, { ...options, method: "POST", body: formData });
  },
  downloadBlob(
    path: string,
    options?: Omit<ApiRequestOptions, "method" | "responseType">,
  ) {
    return apiFetch<Blob>(path, {
      ...options,
      method: "GET",
      responseType: "blob",
    });
  },
};
