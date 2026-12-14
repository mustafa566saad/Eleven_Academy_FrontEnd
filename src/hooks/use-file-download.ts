"use client";

import { useCallback, useState } from "react";
import { apiClient } from "@/lib/api/client";
import { isApiRequestError } from "@/lib/api/errors";

function normalizeDownloadPath(fileUrlOrKey: string): string {
  const stripped = fileUrlOrKey
    .trim()
    .replace(/^https?:\/\/[^/]+/i, "")
    .replace(/^\/api\/v1/i, "");
  if (stripped.startsWith("/")) {
    return stripped;
  }
  return `/files/${stripped.replace(/^\/+/, "")}`;
}

/**
 * Downloads private files via Bearer-authenticated fetch -> Blob -> object URL.
 */
export function useFileDownload(onError?: (error: unknown) => void) {
  const [downloadingUrl, setDownloadingUrl] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const downloadFile = useCallback(
    async (fileUrlOrKey: string, fileName?: string | null) => {
      setDownloadingUrl(fileUrlOrKey);
      setDownloadError(null);
      try {
        const path = normalizeDownloadPath(fileUrlOrKey);
        const blob = await apiClient.downloadBlob(path);
        const objectUrl = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = objectUrl;
        anchor.download = fileName || "download";
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
      } catch (err) {
        const msg = isApiRequestError(err)
          ? err.message
          : err instanceof Error
            ? err.message
            : "Download failed";
        setDownloadError(msg);
        onError?.(err);
      } finally {
        setDownloadingUrl(null);
      }
    },
    [onError]
  );

  return { downloadFile, downloadingUrl, downloadError, setDownloadError };
}
