import { render, screen } from "@testing-library/react";

import { MultisigComparisonView } from "./MultisigComparisonView";

describe("MultisigComparisonView", () => {
  it("compares contract multisig and native tz4 multisig", () => {
    render(<MultisigComparisonView />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Contract vs native multisig" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Contract multisig" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Native tz4 multisig" })
    ).toBeInTheDocument();
    expect(screen.getByText(/smart contracts \(KT1\) with on-chain code and storage/)).toBeInTheDocument();
    expect(screen.getByText(/custom M-of-N approval rules/)).toBeInTheDocument();
    expect(
      screen.getByText(/N-of-N \(all participants must sign every operation\)/)
    ).toBeInTheDocument();
    expect(screen.getByText(/JSON packets/)).toBeInTheDocument();
    expect(screen.queryByText(/clipboard/i)).not.toBeInTheDocument();
    expect(screen.getByText(/reveal proof of possession/)).toBeInTheDocument();
    expect(
      screen.getByText(/not derived from the seed phrase or supported by Ledger/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Step-by-step multisig tutorial" })
    ).toHaveAttribute("href", "/multisig");
    expect(document.title).toBe("Contract vs native multisig — Amami");
  });
});
