"use client";

import { useCallback, useState } from "react";
import { apiClient } from "@/lib/api/client";

/**
 * Downloads private files via Bearer-authenticated fetch -> Blob -> object URL.
 */
export function useFileDownload() {
  const [downloadingUrl, setDownloadingUrl] = useState<string | null>(null);

  const downloadFile = useCallback(
    async (fileUrlOrKey: string, fileName?: string | null) => {
      setDownloadingUrl(fileUrlOrKey);
      try {
        const path = fileUrlOrKey.replace(/^https?:\/\/[^/]+/i, "").replace(/^\/api\/v1/, "");
        const blob = await apiClient.downloadBlob(path);
        const objectUrl = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = objectUrl;
        anchor.download = fileName || "download";
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(objectUrl);
      } finally {
        setDownloadingUrl(null);
      }
    },
    []
  );

  return { downloadFile, downloadingUrl };
}
