import { useEffect, useState } from "react";

import { type DownloadPlatform, type MacArchitecture } from "./downloads";

type UserAgentData = {
  getHighEntropyValues?: (hints: string[]) => Promise<{ architecture?: string }>;
  platform?: string;
};

const getUserAgentData = (): UserAgentData | undefined => {
  if (typeof navigator === "undefined") {
    return undefined;
  }

  return (navigator as Navigator & { userAgentData?: UserAgentData }).userAgentData;
};

export const detectOperatingSystem = (
  userAgent: string,
  userAgentDataPlatform?: string
): DownloadPlatform | null => {
  const reportedPlatform = userAgentDataPlatform?.toLowerCase();

  if (reportedPlatform === "windows") {
    return "windows";
  }

  if (reportedPlatform === "macos") {
    return "macos";
  }

  if (reportedPlatform === "linux") {
    return "linux";
  }

  if (/windows/i.test(userAgent)) {
    return "windows";
  }

  if (/macintosh|mac os x/i.test(userAgent) && !/iphone|ipad|ipod/i.test(userAgent)) {
    return "macos";
  }

  if (/linux/i.test(userAgent) && !/android/i.test(userAgent)) {
    return "linux";
  }

  return null;
};

const architectureFromUserAgent = (architecture?: string): MacArchitecture | null => {
  if (architecture === "x86") {
    return "x64";
  }

  if (architecture === "arm") {
    return "arm64";
  }

  return null;
};

export const useDetectedPlatform = () => {
  const [os] = useState<DownloadPlatform | null>(() => {
    const userAgentData = getUserAgentData();

    return detectOperatingSystem(navigator.userAgent, userAgentData?.platform);
  });
  const [macArchitecture, setMacArchitecture] = useState<MacArchitecture | null>(null);

  useEffect(() => {
    if (os !== "macos") {
      return;
    }

    const userAgentData = getUserAgentData();
    const getHighEntropyValues = userAgentData?.getHighEntropyValues;

    if (!userAgentData || !getHighEntropyValues) {
      return;
    }

    let cancelled = false;

    const loadArchitecture = async () => {
      const values = await getHighEntropyValues.call(userAgentData, ["architecture"]);

      if (cancelled) {
        return;
      }

      const architecture = architectureFromUserAgent(values.architecture);

      if (architecture) {
        setMacArchitecture(architecture);
      }
    };

    void loadArchitecture().catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [os]);

  return { macArchitecture, os };
};
