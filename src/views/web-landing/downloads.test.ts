import { getLatestReleaseDownloads, getReleaseAssetName } from "./downloads";
import { RELEASE_TAG, RELEASE_URLS, RELEASE_VERSION } from "./latestReleaseTestUtils";

describe("release asset names", () => {
  it.each([
    [{ platform: "windows" as const }, `Amami.Setup.${RELEASE_VERSION}.exe`],
    [
      { architecture: "arm64" as const, platform: "macos" as const },
      `Amami-${RELEASE_VERSION}-arm64.dmg`,
    ],
    [{ architecture: "x64" as const, platform: "macos" as const }, `Amami-${RELEASE_VERSION}.dmg`],
    [{ format: "deb" as const, platform: "linux" as const }, `amami_${RELEASE_VERSION}_amd64.deb`],
    [
      { format: "rpm" as const, platform: "linux" as const },
      `amami-${RELEASE_VERSION}.x86_64.rpm`,
    ],
  ])("maps %j to its release asset", (request, assetName) => {
    expect(getReleaseAssetName(request, RELEASE_VERSION)).toBe(assetName);
  });
});

describe("getLatestReleaseDownloads", () => {
  it("builds the download URLs from the package version", () => {
    expect(getLatestReleaseDownloads()).toEqual(RELEASE_URLS);
  });

  it("normalizes a release tag version", () => {
    expect(getLatestReleaseDownloads(RELEASE_TAG)).toEqual(RELEASE_URLS);
  });

  it("builds the expected download URL for every asset", () => {
    const releaseBase = "https://github.com/melon-dog/amami/releases/download/v1.2.3";

    expect(getLatestReleaseDownloads("1.2.3")).toEqual({
      linuxDeb: `${releaseBase}/amami_1.2.3_amd64.deb`,
      linuxRpm: `${releaseBase}/amami-1.2.3.x86_64.rpm`,
      macosArm64: `${releaseBase}/Amami-1.2.3-arm64.dmg`,
      macosX64: `${releaseBase}/Amami-1.2.3.dmg`,
      windows: `${releaseBase}/Amami.Setup.1.2.3.exe`,
    });
  });
});
