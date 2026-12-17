import { render, screen } from "@testing-library/react";

import { Tz4View } from "./Tz4View";

describe("Tz4View", () => {
  it("explains tz4 accounts, generation, backups and current limitations", () => {
    render(<Tz4View />);

    expect(screen.getByRole("heading", { level: 1, name: "tz4 accounts" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "What is a tz4 account?" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Native multisig accounts" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Keys, addresses and backups" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Generating tz4 addresses in Amami" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "What Amami supports today" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Current limitations" })
    ).toBeInTheDocument();

    expect(screen.getByText("Generate tz4 address")).toBeInTheDocument();
    expect(
      screen.getByText(/Tezos defines two signing schemes for native multisig accounts/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Amami currently supports only/)
    ).toHaveTextContent("N-of-N (signature aggregation)");
    expect(screen.getByText(/both using JSON packets/)).toBeInTheDocument();
    expect(screen.queryByText(/clipboard/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Compare contract and native multisig" })
    ).toHaveAttribute("href", "/multisig-comparison");
    expect(
      screen.getByText(/secret key during the backup step/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/native-multisig-invite/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/native-multisig-signature-share/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/regenerate and copy the final proof JSON later/)
    ).toBeInTheDocument();
    expect(
      screen.getByText("octez-client gen keys <alias> --sig bls")
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Tezos does not define a standard HD derivation path from a mnemonic/)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Why Amami cannot generate tz4 keys yet" })
    ).not.toBeInTheDocument();
    expect(document.title).toBe("tz4 accounts — Amami");
  });
});
