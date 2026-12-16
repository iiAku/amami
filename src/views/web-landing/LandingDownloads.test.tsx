import { render, screen, waitFor } from "@testing-library/react";

import { RELEASE_URLS } from "./latestReleaseTestUtils";
import { LandingDownloads } from "./LandingDownloads";

type NavigatorWithUserAgentData = Navigator & {
  userAgentData?: {
    getHighEntropyValues: (hints: string[]) => Promise<{ architecture?: string }>;
    platform?: string;
  };
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (window.navigator as NavigatorWithUserAgentData).userAgentData;
});

describe("LandingDownloads", () => {
  it("links each platform button to its release asset without calling the GitHub API", () => {
    vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    render(<LandingDownloads />);

    expect(screen.getByRole("heading", { name: "Download Amami" })).toBeInTheDocument();

    expect(screen.getByRole("link", { name: /download for windows/i })).toHaveAttribute(
      "href",
      RELEASE_URLS.windows
    );
    expect(screen.getByRole("link", { name: /download for macos/i })).toHaveAttribute(
      "href",
      RELEASE_URLS.macosArm64
    );
    expect(screen.getByRole("link", { name: /download for linux/i })).toHaveAttribute(
      "href",
      RELEASE_URLS.linuxDeb
    );
    expect(screen.getByRole("link", { name: "All download packages" })).toHaveAttribute(
      "href",
      "/downloads"
    );
    expect(screen.getByText("Debian, Ubuntu | .deb package")).toBeInTheDocument();
    expect(screen.getByText("Apple Silicon | .dmg disk image")).toBeInTheDocument();
    expect(screen.queryByText("Intel Mac")).not.toBeInTheDocument();
    expect(screen.queryByText("RPM package")).not.toBeInTheDocument();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByText("Your system")).not.toBeInTheDocument();

    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("href")).not.toMatch(/\/releases\/(latest|tag)/);
    }
  });

  it("highlights the detected operating system and places it in the middle", () => {
    vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
    );

    render(<LandingDownloads />);

    expect(screen.getByRole("link", { name: /download for windows/i })).toHaveClass(
      "text-green-light"
    );
    expect(screen.getByText("Your system")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /download for macos/i })).not.toHaveClass(
      "text-green-light"
    );

    const detectedCard = screen
      .getByRole("heading", { level: 3, name: "Windows" })
      .closest("article");

    expect(detectedCard).toHaveClass("rounded-xl", "border-green/50", "bg-gray-900");
    expect(detectedCard?.querySelector(".rounded-full")).toBeNull();

    const cardHeadings = screen
      .getAllByRole("heading", { level: 3 })
      .map(heading => heading.textContent);

    expect(cardHeadings).toEqual(["macOS", "Windows", "Linux"]);
  });

  it("keeps the detected Linux card in the middle", () => {
    vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (X11; Linux x86_64)"
    );

    render(<LandingDownloads />);

    expect(
      screen.getAllByRole("heading", { level: 3 }).map(heading => heading.textContent)
    ).toEqual(["Windows", "Linux", "macOS"]);
    expect(screen.getByText("Your system")).toBeInTheDocument();
  });

  it("switches the macOS primary download to Intel when the browser reports x86", async () => {
    Object.defineProperty(window.navigator, "userAgentData", {
      configurable: true,
      value: {
        getHighEntropyValues: vi.fn(async () => ({ architecture: "x86" })),
        platform: "macOS",
      },
    });

    render(<LandingDownloads />);

    const primaryMacLink = screen.getByRole("link", { name: /download for macos/i });

    await waitFor(() => expect(primaryMacLink).toHaveAttribute("href", RELEASE_URLS.macosX64));
    expect(screen.getByText("Intel | .dmg disk image")).toBeInTheDocument();
    expect(screen.queryByText("Intel Mac")).not.toBeInTheDocument();
    expect(screen.queryByText("Apple Silicon")).not.toBeInTheDocument();
  });
});
