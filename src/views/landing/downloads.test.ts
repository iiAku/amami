import {
  LATEST_RELEASE_API_URL,
  fetchLatestReleaseDownloads,
  getReleaseAssetName,
  parseLatestReleaseDownloads,
} from "./downloads";
import {
  RELEASE_URLS,
  RELEASE_VERSION,
  latestReleaseFixture,
} from "./latestReleaseTestUtils";

describe("release asset names", () => {
  it.each([
    [{ platform: "windows" as const }, "Amami.Setup.0.15.0.exe"],
    [{ architecture: "arm64" as const, platform: "macos" as const }, "Amami-0.15.0-arm64.dmg"],
    [{ architecture: "x64" as const, platform: "macos" as const }, "Amami-0.15.0.dmg"],
    [{ format: "deb" as const, platform: "linux" as const }, "amami_0.15.0_amd64.deb"],
    [{ format: "rpm" as const, platform: "linux" as const }, "amami-0.15.0.x86_64.rpm"],
  ])("maps %j to its release asset", (request, assetName) => {
    expect(getReleaseAssetName(request, RELEASE_VERSION)).toBe(assetName);
  });
});

describe("parseLatestReleaseDownloads", () => {
  it("maps the GitHub release assets to direct download URLs", () => {
    expect(parseLatestReleaseDownloads(latestReleaseFixture)).toEqual(RELEASE_URLS);
  });

  it("returns null for a payload without a tag or assets", () => {
    expect(parseLatestReleaseDownloads({})).toBeNull();
    expect(parseLatestReleaseDownloads({ tag_name: "v0.15.0" })).toBeNull();
  });

  it("keeps missing assets as null", () => {
    expect(
      parseLatestReleaseDownloads({
        assets: [],
        tag_name: "v0.15.0",
      })
    ).toEqual({
      linuxDeb: null,
      linuxRpm: null,
      macosArm64: null,
      macosX64: null,
      windows: null,
    });
  });
});

describe("fetchLatestReleaseDownloads", () => {
  it("requests the latest GitHub release and returns its downloads", async () => {
    const fetcher = vi.fn(async () =>
      new Response(JSON.stringify(latestReleaseFixture), { status: 200 })
    );

    expect(await fetchLatestReleaseDownloads(fetcher)).toEqual(RELEASE_URLS);
    expect(fetcher).toHaveBeenCalledWith(LATEST_RELEASE_API_URL, { signal: undefined });
  });

  it("throws when the GitHub API fails or returns an unexpected payload", async () => {
    await expect(
      fetchLatestReleaseDownloads(vi.fn(async () => new Response(null, { status: 500 })))
    ).rejects.toThrow("GitHub API responded with 500");

    await expect(
      fetchLatestReleaseDownloads(
        vi.fn(async () => new Response(JSON.stringify({}), { status: 200 }))
      )
    ).rejects.toThrow("Unexpected GitHub release payload");
  });
});
