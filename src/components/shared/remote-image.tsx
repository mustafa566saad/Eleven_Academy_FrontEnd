"use client";

import { useState, type ReactNode } from "react";
import Image, { type ImageProps } from "next/image";
import { ImageOff } from "lucide-react";

interface RemoteImageProps extends Omit<ImageProps, "onError"> {
  fallback?: ReactNode;
}

/**
 * Renders backend-hosted images (/api/v1/files/* or remote URLs) with:
 * - Direct pass-through (unoptimized) for /api/v1/files/* proxy paths so Next.js
 *   /_next/image doesn't fail on dynamic/rewritten backend streams.
 * - Graceful fallback UI if the backend returns 404 or the image fails to decode.
 */
export function RemoteImage({
  src,
  alt,
  fallback,
  unoptimized,
  ...props
}: RemoteImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const srcKey = typeof src === "string" ? src : "";

  if (!src || (srcKey && failedSrc === srcKey)) {
    if (fallback !== undefined) {
      return <>{fallback}</>;
    }
    return (
      <div
        role="img"
        aria-label={alt}
        className="flex h-full w-full items-center justify-center bg-[#0d1418] text-eleven-silver/45"
      >
        <ImageOff className="h-6 w-6" aria-hidden="true" />
      </div>
    );
  }

  const isProxiedApi = typeof src === "string" && src.startsWith("/api/");

  return (
    <Image
      src={src}
      alt={alt}
      unoptimized={unoptimized ?? isProxiedApi}
      onError={() => {
        if (srcKey) setFailedSrc(srcKey);
      }}
      {...props}
    />
  );
}
