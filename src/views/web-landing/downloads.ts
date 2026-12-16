import { version as appVersion } from "../../../package.json";

export type DownloadPlatform = "windows" | "macos" | "linux";
export type MacArchitecture = "arm64" | "x64";
export type LinuxPackageFormat = "deb" | "rpm";

export type DownloadRequest =
  | { platform: "windows" }
  | { platform: "macos"; architecture: MacArchitecture }
  | { platform: "linux"; format: LinuxPackageFormat };

export type DownloadAssetKey =
  | "windows"
  | "macosArm64"
  | "macosX64"
  | "linuxDeb"
  | "linuxRpm";

export type LatestReleaseDownloads = Record<DownloadAssetKey, string>;

export const APP_VERSION = appVersion;
export const GITHUB_REPOSITORY_URL = "https://github.com/melon-dog/amami";
const RELEASES_URL = `${GITHUB_REPOSITORY_URL}/releases`;

export const DOWNLOAD_REQUESTS: Record<DownloadAssetKey, DownloadRequest> = {
  linuxDeb: { format: "deb", platform: "linux" },
  linuxRpm: { format: "rpm", platform: "linux" },
  macosArm64: { architecture: "arm64", platform: "macos" },
  macosX64: { architecture: "x64", platform: "macos" },
  windows: { platform: "windows" },
};

export const getReleaseAssetName = (request: DownloadRequest, version: string): string => {
  switch (request.platform) {
    case "windows":
      return `Amami.Setup.${version}.exe`;
    case "macos":
      return request.architecture === "arm64"
        ? `Amami-${version}-arm64.dmg`
        : `Amami-${version}.dmg`;
    case "linux":
      return request.format === "deb"
        ? `amami_${version}_amd64.deb`
        : `amami-${version}.x86_64.rpm`;
  }
};

const normalizeVersion = (version: string): string => version.replace(/^v/, "");

export const getLatestReleaseDownloads = (
  version: string = APP_VERSION
): LatestReleaseDownloads => {
  const normalizedVersion = normalizeVersion(version);

  const getDownloadUrl = (key: DownloadAssetKey): string => {
    const assetName = getReleaseAssetName(DOWNLOAD_REQUESTS[key], normalizedVersion);

    return `${RELEASES_URL}/download/v${normalizedVersion}/${assetName}`;
  };

  return {
    linuxDeb: getDownloadUrl("linuxDeb"),
    linuxRpm: getDownloadUrl("linuxRpm"),
    macosArm64: getDownloadUrl("macosArm64"),
    macosX64: getDownloadUrl("macosX64"),
    windows: getDownloadUrl("windows"),
  };
};
