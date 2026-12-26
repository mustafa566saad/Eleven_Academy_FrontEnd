"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { useCooldown } from "./cooldown";
import { cooldownExpiry } from "@/lib/auth/rate-limit";
import { isRateLimited } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";

interface GoogleCredentialResponse {
  credential?: string;
  select_by?: string;
}

interface GoogleIdConfiguration {
  client_id: string;
  callback: (response: GoogleCredentialResponse) => void;
  auto_select?: boolean;
  cancel_on_tap_outside?: boolean;
}

interface GoogleButtonConfiguration {
  type?: "standard" | "icon";
  theme?: "outline" | "filled_blue" | "filled_black";
  size?: "large" | "medium" | "small";
  text?: "signin_with" | "signup_with" | "continue_with" | "signin";
  shape?: "rectangular" | "pill" | "circle" | "square";
  logo_alignment?: "left" | "center";
  width?: number;
  locale?: string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: GoogleIdConfiguration) => void;
          renderButton: (
            parent: HTMLElement,
            options: GoogleButtonConfiguration,
          ) => void;
          cancel: () => void;
        };
      };
    };
  }
}

const GIS_SCRIPT_ID = "google-identity-services-script";
const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

let gisLoadPromise: Promise<void> | null = null;

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Window unavailable"));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  if (gisLoadPromise) {
    return gisLoadPromise;
  }

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(
      GIS_SCRIPT_ID,
    ) as HTMLScriptElement | null;

    if (existing) {
      if (window.google?.accounts?.id) {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => {
          gisLoadPromise = null;
          reject(new Error("Failed to load Google Identity Services"));
        },
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.id = GIS_SCRIPT_ID;
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error("Failed to load Google Identity Services"));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

function GoogleMarkIcon() {
  return (
    <svg
      className="h-5 w-5 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

interface GoogleAuthButtonProps {
  mode: "signin" | "signup";
  onCredential: (idToken: string) => Promise<void>;
  onError?: (message: string) => void;
  disabled?: boolean;
}

export function GoogleAuthButton(props: GoogleAuthButtonProps) {
  const cooldown = useCooldown("auth-general");
  return (
    <>
      {cooldown.warning}
      {cooldown.blocked ? (
        <Button type="button" disabled className="w-full">{cooldown.label}</Button>
      ) : (
        <GoogleSignIn {...props} />
      )}
    </>
  );
}

function GoogleSignIn({
  mode,
  onCredential,
  onError,
  disabled = false,
}: GoogleAuthButtonProps) {
  const t = useTranslations("auth");
  const exchanging = useRef(false);
  const locale = useLocale();
  const containerRef = useRef<HTMLDivElement>(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const [isExchanging, setIsExchanging] = useState(false);
  const [scriptFailed, setScriptFailed] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
  }, [onCredential, onError]);

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || "";

  useEffect(() => {
    if (!clientId) return;

    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;

    function renderGisButton() {
      const target = containerRef.current;
      const gsi = window.google?.accounts?.id;
      if (!target || !gsi) return;

      const measuredWidth = Math.min(
        Math.max(Math.floor(target.clientWidth), 220),
        400,
      );

      target.innerHTML = "";
      gsi.renderButton(target, {
        type: "standard",
        theme: "filled_black",
        size: "large",
        text: mode === "signup" ? "signup_with" : "continue_with",
        shape: "rectangular",
        logo_alignment: "center",
        width: measuredWidth,
        locale,
      });
    }

    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled) return;
        const gsi = window.google?.accounts?.id;
        if (!gsi) {
          setScriptFailed(true);
          return;
        }

        gsi.initialize({
          client_id: clientId,
          auto_select: false,
          cancel_on_tap_outside: true,
          callback: async (response: GoogleCredentialResponse) => {
            if (cancelled || disabled || exchanging.current || cooldownExpiry("auth-general")) return;
            if (!response.credential) {
              onErrorRef.current?.(t("googleLoadError"));
              return;
            }
            exchanging.current = true;
            setIsExchanging(true);
            try {
              await onCredentialRef.current(response.credential);
            } catch (error) {
              if (!isRateLimited(error)) onErrorRef.current?.(t("googleLoadError"));
            } finally {
              exchanging.current = false;
              setIsExchanging(false);
            }
          },
        });

        renderGisButton();
        setIsReady(true);

        if (containerRef.current && typeof ResizeObserver !== "undefined") {
          let lastWidth = Math.floor(containerRef.current.clientWidth);
          resizeObserver = new ResizeObserver((entries) => {
            const nextWidth = Math.floor(entries[0]?.contentRect.width ?? 0);
            if (nextWidth > 0 && Math.abs(nextWidth - lastWidth) >= 16) {
              lastWidth = nextWidth;
              renderGisButton();
            }
          });
          resizeObserver.observe(containerRef.current);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setScriptFailed(true);
        }
      });

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
    };
  }, [clientId, locale, mode, t, disabled]);

  // Fallback button when NEXT_PUBLIC_GOOGLE_CLIENT_ID is not yet set or script fails
  if (!clientId || scriptFailed) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() =>
          onError?.(
            !clientId ? t("googleNotConfigured") : t("googleLoadError"),
          )
        }
        className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-eleven-teal/75 bg-[#11181d] px-4 text-sm font-semibold text-white transition hover:border-eleven-mint/80 hover:bg-[#151f26] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <GoogleMarkIcon />
        <span>{t("continueWithGoogle")}</span>
      </button>
    );
  }

  return (
    <div className="relative w-full">
      <div
        ref={containerRef}
        inert={disabled || isExchanging}
        className={`flex min-h-[44px] w-full items-center justify-center overflow-hidden rounded-xl transition-opacity ${
          disabled || isExchanging ? "pointer-events-none opacity-45" : ""
        }`}
      />

      {!isReady && !isExchanging && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex h-[44px] items-center justify-center gap-3 rounded-xl border border-eleven-teal/70 bg-[#11181d] text-sm font-semibold text-eleven-silver"
        >
          <GoogleMarkIcon />
          <span>{t("continueWithGoogle")}</span>
        </div>
      )}

      {isExchanging && (
        <div
          role="status"
          className="absolute inset-0 flex items-center justify-center gap-2 rounded-xl border border-eleven-mint/40 bg-eleven-obsidian/90 text-sm font-medium text-eleven-mint backdrop-blur-xs"
        >
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>{t("googleSigningIn")}</span>
        </div>
      )}
    </div>
  );
}
