import { render, screen } from "@testing-library/react";

import { RELEASE_URLS, mockLatestReleaseFetch } from "./latestReleaseTestUtils";
import { LandingView } from "./LandingView";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("LandingView", () => {
  it("shows the download call to action, platform buttons, preview, features and legal links", async () => {
    mockLatestReleaseFetch();
    render(<LandingView />);

    expect(screen.getByRole("heading", { level: 1, name: "Amami" })).toBeInTheDocument();
    expect(screen.getByText(/feature-rich, self-custodial/i)).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Download" })).toHaveAttribute("href", "#download");
    expect(screen.getByRole("link", { name: /^download amami$/i })).toHaveAttribute(
      "href",
      "#download"
    );

    expect(await screen.findByRole("link", { name: /download for windows/i })).toHaveAttribute(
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

    expect(screen.queryByRole("link", { name: /source on github/i })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "GitHub" })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/melon-dog/amami"
    );

    expect(screen.getByTestId("wallet-preview")).toBeInTheDocument();
    expect(screen.getByText("Main Account")).toBeInTheDocument();
    expect(screen.getByText("Amami Ledger")).toBeInTheDocument();
    expect(screen.getByText("Team Multisig")).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "HD & Hardware Accounts" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Multi-signature Contracts" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Batch Operations & CSV" })).toBeInTheDocument();

    const featureCard = screen
      .getByRole("heading", { name: "HD & Hardware Accounts" })
      .closest("article");

    expect(featureCard).toHaveClass("rounded-xl", "border", "border-gray-700", "bg-gray-900");
    expect(featureCard?.querySelector(".rounded-full")).toBeNull();

    expect(screen.getByRole("link", { name: "Terms of Service" })).toHaveAttribute("href", "/tos");
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute(
      "href",
      "/privacypolicy"
    );
  });
});
