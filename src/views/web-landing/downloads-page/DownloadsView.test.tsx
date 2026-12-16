import { render, screen } from "@testing-library/react";

import { RELEASE_URLS } from "../latestReleaseTestUtils";
import { DownloadsView } from "./DownloadsView";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("DownloadsView", () => {
  it("lists the release packages grouped by operating system", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    render(<DownloadsView />);

    expect(screen.getByRole("heading", { level: 1, name: "Downloads" })).toBeInTheDocument();
    expect(document.title).toBe("Downloads — Amami");

    for (const title of ["Windows", "macOS", "Linux"]) {
      expect(screen.getByRole("heading", { level: 2, name: title })).toBeInTheDocument();
    }

    expect(screen.getByRole("link", { name: "Download Windows installer" })).toHaveAttribute(
      "href",
      RELEASE_URLS.windows
    );
    expect(screen.getByRole("link", { name: "Download Apple Silicon" })).toHaveAttribute(
      "href",
      RELEASE_URLS.macosArm64
    );
    expect(screen.getByRole("link", { name: "Download Intel Mac" })).toHaveAttribute(
      "href",
      RELEASE_URLS.macosX64
    );
    expect(screen.getByRole("link", { name: "Download Debian / Ubuntu" })).toHaveAttribute(
      "href",
      RELEASE_URLS.linuxDeb
    );
    expect(screen.getByRole("link", { name: "Download Fedora / RHEL" })).toHaveAttribute(
      "href",
      RELEASE_URLS.linuxRpm
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
