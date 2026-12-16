import { render, screen } from "@testing-library/react";

import { Tz4View } from "./Tz4View";

describe("Tz4View", () => {
  it("explains tz4 accounts, Amami's support and the current limitations", () => {
    render(<Tz4View />);

    expect(screen.getByRole("heading", { level: 1, name: "tz4 accounts" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "What is a tz4 account?" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Native multisig accounts" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "What Amami supports today" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Why Amami cannot generate tz4 keys yet" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Current limitations" })
    ).toBeInTheDocument();

    expect(
      screen.getByText("octez-client gen keys <alias> --sig bls")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Taquito issue tracker" })
    ).toHaveAttribute("href", "https://github.com/ecadlabs/taquito/issues");
    expect(
      screen.getByRole("link", { name: "Taquito repository" })
    ).toHaveAttribute("href", "https://github.com/ecadlabs/taquito");
    expect(document.title).toBe("tz4 accounts — Amami");
  });
});
