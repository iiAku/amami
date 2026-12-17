import { mnemonic1 } from "@amami/test-utils";

import { DerivationPath, normalizeDerivationPath, validateDerivationPath } from "./DerivationPath";
import { act, render, screen, userEvent, waitFor, within } from "../../../mocks/testUtils";

const goToStepMock = vi.fn();

describe("<DerivationPath />", () => {
  it("links to the derivation path guide", () => {
    render(
      <DerivationPath
        account={{ type: "ledger", label: "ledger account" }}
        goToStep={goToStepMock}
      />
    );

    const link = screen.getByRole("link", { name: "What's a Derivation Path?" });

    expect(link).toHaveAttribute("href", "https://amami.jtez.xyz/derivation-path");
    expect(link).toHaveAttribute("target", "_blank");
  });

  describe.each([
    {
      account: { type: "ledger" as const, label: "ledger account" },
      nextPage: "restoreLedger",
      derivationPathTemplate: "44'/1729'/?'/0'",
    },
    {
      account: { type: "mnemonic" as const, label: "mnemonic account", mnemonic: mnemonic1 },
      nextPage: "masterPassword",
      derivationPathTemplate: "44'/1729'/?'/0'",
    },
  ])("For $account.type", ({ account, nextPage, derivationPathTemplate }) => {
    it("uses default path pattern", async () => {
      const user = userEvent.setup();
      render(<DerivationPath account={account} goToStep={goToStepMock} />);

      const confirmBtn = screen.getByRole("button", { name: "Continue" });
      await waitFor(() => expect(confirmBtn).toBeEnabled());

      await act(() => user.click(confirmBtn));

      expect(goToStepMock).toHaveBeenCalledWith({
        type: nextPage,
        account: {
          ...account,
          curve: "ed25519",
          derivationPath: undefined,
          derivationPathTemplate: derivationPathTemplate,
        },
      });
    });

    it("allows to select a custom path pattern", async () => {
      const user = userEvent.setup();
      const standard5PieceDerivationPath = "44'/1729'/?'/0'/0'";

      render(<DerivationPath account={account} goToStep={goToStepMock} />);

      const confirmBtn = screen.getByRole("button", { name: "Continue" });

      await act(() => user.click(screen.getByTestId("select-input")));

      expect(screen.getByTestId("select-options")).toBeInTheDocument();

      await act(() => user.click(screen.getByText(`m/${standard5PieceDerivationPath}`)));
      expect(screen.getByTestId("select-input")).toHaveTextContent(standard5PieceDerivationPath);
      expect(confirmBtn).toBeEnabled();

      await act(() => user.click(confirmBtn));

      expect(goToStepMock).toHaveBeenCalledWith({
        type: nextPage,
        account: {
          ...account,
          curve: "ed25519",
          derivationPathTemplate: standard5PieceDerivationPath,
          derivationPath: undefined,
        },
      });
    });

    it("keeps a previously selected curve when returning to the step", async () => {
      const user = userEvent.setup();
      render(
        <DerivationPath account={{ ...account, curve: "p256" }} goToStep={goToStepMock} />
      );

      const confirmBtn = screen.getByRole("button", { name: "Continue" });
      await waitFor(() => expect(confirmBtn).toBeEnabled());
      await act(() => user.click(confirmBtn));

      expect(goToStepMock).toHaveBeenCalledWith({
        type: nextPage,
        account: {
          ...account,
          curve: "p256",
          derivationPath: undefined,
          derivationPathTemplate,
        },
      });
    });

    it.each([
      { curve: "secp256k1", label: "Secp256k1 (tz2)" },
      { curve: "p256", label: "P-256 (tz3)" },
    ] as const)("allows selecting the $curve curve in advanced options", async ({
      curve,
      label,
    }) => {
      const user = userEvent.setup();
      render(<DerivationPath account={account} goToStep={goToStepMock} />);

      expect(screen.queryByTestId("curve-select")).not.toBeInTheDocument();

      await act(() => user.click(screen.getByTestId("advanced-options-toggle")));
      expect(screen.getByTestId("curve-select")).toBeInTheDocument();

      const curveSelect = within(screen.getByTestId("curve-select"));
      await act(() => user.click(curveSelect.getByTestId("select-input")));
      await act(() => user.click(screen.getByText(label)));

      const confirmBtn = screen.getByRole("button", { name: "Continue" });
      await waitFor(() => expect(confirmBtn).toBeEnabled());
      await act(() => user.click(confirmBtn));

      expect(goToStepMock).toHaveBeenCalledWith({
        type: nextPage,
        account: {
          ...account,
          curve,
          derivationPath: undefined,
          derivationPathTemplate,
        },
      });
    });
  });
});

describe("normalizeDerivationPath", () => {
  it("removes leading and trailing spaces", () => {
    expect(normalizeDerivationPath(" 44'/1729'/?'/0' \t")).toBe("44'/1729'/?'/0'");
  });

  it("removes the leading m/ prefix", () => {
    expect(normalizeDerivationPath("m/44'/1729'/?'/0'")).toBe("44'/1729'/?'/0'");
    expect(normalizeDerivationPath("M/44'/1729'/?'/0'")).toBe("44'/1729'/?'/0'");
  });
});

describe("validateDerivationPath", () => {
  it("returns error message when path is empty", () => {
    expect(validateDerivationPath("")).toBe("Derivation path is required");
  });

  it("returns error message when path does not start with 44'/1729'/", () => {
    expect(validateDerivationPath("44'/1234'/0'/0'")).toBe(
      "Derivation path must start with `44'/1729'/`"
    );
  });

  it("returns error message when path is invalid", () => {
    expect(validateDerivationPath("44'/1729'/abc'/0'")).toBe("Invalid derivation path");
  });

  it("returns true when path is valid", () => {
    expect(validateDerivationPath("44'/1729'/0'/0'")).toBe(true);
  });

  it("is normalized before validation", () => {
    expect(validateDerivationPath("\t  M/44'/1729'/0'/0'   ")).toBe(true);
  });
});
