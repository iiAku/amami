import { detectOperatingSystem } from "./useDetectedPlatform";

describe("detectOperatingSystem", () => {
  it("prefers the User-Agent Client Hints platform", () => {
    expect(detectOperatingSystem("Mozilla/5.0", "Windows")).toBe("windows");
    expect(detectOperatingSystem("Mozilla/5.0", "macOS")).toBe("macos");
    expect(detectOperatingSystem("Mozilla/5.0", "Linux")).toBe("linux");
  });

  it("falls back to the user agent string", () => {
    expect(
      detectOperatingSystem("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
    ).toBe("windows");
    expect(
      detectOperatingSystem("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)")
    ).toBe("macos");
    expect(
      detectOperatingSystem("Mozilla/5.0 (X11; Linux x86_64)")
    ).toBe("linux");
  });

  it("ignores mobile and unknown platforms", () => {
    expect(
      detectOperatingSystem("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")
    ).toBeNull();
    expect(
      detectOperatingSystem("Mozilla/5.0 (Linux; Android 15; Pixel 9)")
    ).toBeNull();
    expect(detectOperatingSystem("jsdom")).toBeNull();
  });
});
