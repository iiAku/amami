import { render, screen } from "@testing-library/react";

import { MultisigTutorialView } from "./MultisigTutorialView";

const expectText = (text: string) => {
  expect(screen.getAllByText(text).length).toBeGreaterThan(0);
};

describe("MultisigTutorialView", () => {
  it("explains how to create and use contract and native tz4 multisigs", () => {
    render(<MultisigTutorialView />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Multisig tutorial" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Compare contract and native multisig" })
    ).toHaveAttribute("href", "/multisig-comparison");
    expect(screen.getByRole("link", { name: "Read about tz4 accounts" })).toHaveAttribute(
      "href",
      "/tz4"
    );
    expect(
      screen.getByText(
        /Amami coordinates native multisig setup and signing with JSON packets/
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Never share your seed phrase, secret keys or master password/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/JSON packets only contain public keys, proofs, addresses and signatures/)
    ).toBeInTheDocument();
    expect(screen.queryByText(/clipboard/i)).not.toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Contract multisig tutorial" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Native tz4 multisig tutorial" })
    ).toBeInTheDocument();

    [
      "Create New Multisig",
      "Contract Multisig",
      "Account Name",
      "Continue",
      "Select Approvers",
      "+ Add Approver",
      "Min No. of approvals:",
      "Review",
      "Creation Fee Payer",
      "Submit Contract",
      "Pending",
      "Approve",
      "Execute",
    ].forEach(expectText);

    [
      "Native tz4 Multisig (BLS)",
      "Create multisig as coordinator",
      "Join a multisig as participant",
      "Review multisig",
      "Create multisig",
      "Done, I've sent it",
      "Generate fragment",
      "Aggregate & save proof",
      "Final proof",
      "Add multisig to my Amami",
      "Save multisig proof",
      "Finish",
      "Create signing request",
      "Sign request",
      "Continue to signatures",
      "Add signature share",
      "Submit operation",
      "Generate new request",
      "Continue setup",
      "Complete multisig proof",
    ].forEach(expectText);

    expect(screen.getByText(/only as N-of-N/)).toBeInTheDocument();
    expect(screen.getByText(/M-of-N/)).toBeInTheDocument();
    expect(screen.getByText(/no relay or shared inbox/)).toBeInTheDocument();
    expect(
      screen.getByText(/Ledger hardware wallets do not support tz4/)
    ).toBeInTheDocument();
    expect(screen.getByText(/not derived from the seed phrase/)).toBeInTheDocument();
    expect(document.title).toBe("Multisig tutorial — Amami");
  });
});
