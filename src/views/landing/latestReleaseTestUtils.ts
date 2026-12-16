import { type GitHubRelease } from "./downloads";

export const RELEASE_TAG = "v0.15.0";
export const RELEASE_VERSION = "0.15.0";

const RELEASE_DOWNLOAD_BASE = "https://github.com/melon-dog/amami/releases/download/v0.15.0";

export const RELEASE_URLS = {
  linuxDeb: `${RELEASE_DOWNLOAD_BASE}/amami_0.15.0_amd64.deb`,
  linuxRpm: `${RELEASE_DOWNLOAD_BASE}/amami-0.15.0.x86_64.rpm`,
  macosArm64: `${RELEASE_DOWNLOAD_BASE}/Amami-0.15.0-arm64.dmg`,
  macosX64: `${RELEASE_DOWNLOAD_BASE}/Amami-0.15.0.dmg`,
  windows: `${RELEASE_DOWNLOAD_BASE}/Amami.Setup.0.15.0.exe`,
} as const;

export const latestReleaseFixture: GitHubRelease = {
  assets: [
    { browser_download_url: RELEASE_URLS.windows, name: "Amami.Setup.0.15.0.exe" },
    { browser_download_url: RELEASE_URLS.macosArm64, name: "Amami-0.15.0-arm64.dmg" },
    { browser_download_url: RELEASE_URLS.macosX64, name: "Amami-0.15.0.dmg" },
    { browser_download_url: RELEASE_URLS.linuxDeb, name: "amami_0.15.0_amd64.deb" },
    { browser_download_url: RELEASE_URLS.linuxRpm, name: "amami-0.15.0.x86_64.rpm" },
  ],
  tag_name: RELEASE_TAG,
};

export const mockLatestReleaseFetch = () => {
  const fetchMock = vi.fn(() =>
    Promise.resolve(
      new Response(JSON.stringify(latestReleaseFixture), {
        headers: { "Content-Type": "application/json" },
        status: 200,
      })
    )
  );

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
};
