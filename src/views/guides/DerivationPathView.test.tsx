import { render, screen } from "@testing-library/react";

import { DerivationPathView } from "./DerivationPathView";

describe("DerivationPathView", () => {
  it("explains how Amami derives Tezos accounts from a seed phrase", () => {
    render(<DerivationPathView />);

    expect(screen.getByRole("heading", { level: 1, name: "Derivation paths" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "One seed, many keys" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Anatomy of a Tezos path" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Why the path matters when restoring" })
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Default or custom in Amami" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Signing curves: tz1, tz2 and tz3" })
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Keep it safe" })).toBeInTheDocument();

    expect(screen.getByText("m/44'/1729'/0'/0'")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "BIP-44" })).toHaveAttribute(
      "href",
      "https://github.com/bitcoin/bips/blob/master/bip-0044.mediawiki"
    );
    expect(screen.getByRole("link", { name: "SLIP-44 registry" })).toHaveAttribute(
      "href",
      "https://github.com/satoshilabs/slips/blob/master/slip-0044.md"
    );
    expect(document.title).toBe("Derivation paths — Amami");
  });
});
