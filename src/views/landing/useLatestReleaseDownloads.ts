import { useCallback, useEffect, useState } from "react";

import {
  type LatestReleaseDownloads,
  fetchLatestReleaseDownloads,
} from "./downloads";

export type LatestReleaseStatus = "error" | "loading" | "ready";

export const useLatestReleaseDownloads = () => {
  const [status, setStatus] = useState<LatestReleaseStatus>("loading");
  const [links, setLinks] = useState<LatestReleaseDownloads | null>(null);
  const [requestCount, setRequestCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    const loadDownloads = async () => {
      try {
        const downloads = await fetchLatestReleaseDownloads(fetch, controller.signal);

        if (!cancelled) {
          setLinks(downloads);
          setStatus("ready");
        }
      } catch {
        if (!cancelled) {
          setLinks(null);
          setStatus("error");
        }
      }
    };

    void loadDownloads();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [requestCount]);

  const reload = useCallback(() => {
    setLinks(null);
    setStatus("loading");
    setRequestCount(count => count + 1);
  }, []);

  return { links, reload, status };
};
