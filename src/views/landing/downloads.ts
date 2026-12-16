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

export type LatestReleaseDownloads = Record<DownloadAssetKey, string | null>;

type GitHubReleaseAsset = {
  browser_download_url?: string;
  name?: string;
};

export type GitHubRelease = {
  assets?: GitHubReleaseAsset[];
  tag_name?: string;
};

export const GITHUB_REPOSITORY_URL = "https://github.com/melon-dog/amami";
export const LATEST_RELEASE_API_URL =
  "https://api.github.com/repos/melon-dog/amami/releases/latest";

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

export const parseLatestReleaseDownloads = (
  release: GitHubRelease
): LatestReleaseDownloads | null => {
  const { assets, tag_name: tagName } = release;

  if (!tagName || !assets) {
    return null;
  }

  const version = tagName.replace(/^v/, "");

  const findDownloadUrl = (key: DownloadAssetKey): string | null => {
    const assetName = getReleaseAssetName(DOWNLOAD_REQUESTS[key], version);
    const asset = assets.find(({ name }) => name === assetName);

    return asset?.browser_download_url ?? null;
  };

  return {
    linuxDeb: findDownloadUrl("linuxDeb"),
    linuxRpm: findDownloadUrl("linuxRpm"),
    macosArm64: findDownloadUrl("macosArm64"),
    macosX64: findDownloadUrl("macosX64"),
    windows: findDownloadUrl("windows"),
  };
};

type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

export const fetchLatestReleaseDownloads = async (
  fetcher: Fetcher = fetch,
  signal?: AbortSignal
): Promise<LatestReleaseDownloads> => {
  const response = await fetcher(LATEST_RELEASE_API_URL, { signal });

  if (!response.ok) {
    throw new Error(`GitHub API responded with ${response.status}`);
  }

  const release = (await response.json()) as GitHubRelease;
  const downloads = parseLatestReleaseDownloads(release);

  if (!downloads || Object.values(downloads).some(downloadUrl => !downloadUrl)) {
    throw new Error("Unexpected GitHub release payload");
  }

  return downloads;
};
