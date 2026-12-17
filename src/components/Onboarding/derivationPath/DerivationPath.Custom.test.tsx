import { mnemonic1 } from "@amami/test-utils";
import { deriveSecretKey } from "@amami/tezos";

import { DerivationPath } from "./DerivationPath";
import {
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from "../../../mocks/testUtils";

const goToStepMock = vi.fn();

const mnemonicAccount = { type: "mnemonic" as const, label: "account label", mnemonic: mnemonic1 };
const ledgerAccount = { type: "ledger" as const, label: "account label" };

describe("<DerivationPath />", () => {
  describe("With custom path", () => {
    it("validates custom path", async () => {
      render(<DerivationPath account={mnemonicAccount} goToStep={goToStepMock} />);

      await userEvent.click(screen.getByTestId("custom-path-switch"));

      const customPathInput = screen.getByTestId("custom-path-input");
      fireEvent.change(customPathInput, { target: { value: "random text" } });
      fireEvent.blur(customPathInput);

      await waitFor(() => expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled());
      await waitFor(() =>
        expect(screen.getByTestId("error-message")).toHaveTextContent(
          "Derivation path must start with `44'/1729'/`"
        )
      );
    });

    it("converts mnemonic to a secret key account when custom path is selected", async () => {
      render(<DerivationPath account={mnemonicAccount} goToStep={goToStepMock} />);

      await userEvent.click(screen.getByTestId("custom-path-switch"));

      const customPathInput = screen.getByTestId("custom-path-input");
      fireEvent.change(customPathInput, { target: { value: "44'/1729'/0'/0'" } });
      fireEvent.blur(customPathInput);

      const confirmBtn = screen.getByRole("button", { name: "Continue" });

      await waitFor(() => expect(confirmBtn).toBeEnabled());

      fireEvent.click(confirmBtn);

      await waitFor(() =>
        expect(goToStepMock).toHaveBeenCalledWith({
          type: "masterPassword",
          account: {
            type: "secret_key",
            label: "account label",
            secretKey:
              "edskRicpWcBughiZrP7jDEXse7gMSwa1HG6CEEHZa9y6eBYfpoAii3BqFdemgfpehhbGjxgkPpECxqcCQReGNLsAsh46TwGDEA",
          },
        })
      );
    });

    it("normalizes the custom path before deriving the secret key", async () => {
      render(<DerivationPath account={mnemonicAccount} goToStep={goToStepMock} />);

      await userEvent.click(screen.getByTestId("custom-path-switch"));

      const customPathInput = screen.getByTestId("custom-path-input");
      fireEvent.change(customPathInput, { target: { value: "M/44'/1729'/0'/0'" } });
      fireEvent.blur(customPathInput);

      const confirmBtn = screen.getByRole("button", { name: "Continue" });

      await waitFor(() => expect(confirmBtn).toBeEnabled());

      fireEvent.click(confirmBtn);

      await waitFor(() =>
        expect(goToStepMock).toHaveBeenCalledWith({
          type: "masterPassword",
          account: {
            type: "secret_key",
            label: "account label",
            secretKey:
              "edskRicpWcBughiZrP7jDEXse7gMSwa1HG6CEEHZa9y6eBYfpoAii3BqFdemgfpehhbGjxgkPpECxqcCQReGNLsAsh46TwGDEA",
          },
        })
      );
    });

    it("sets a hardcoded derivation path for a ledger account", async () => {
      const derivationPath = "44'/1729'/0'/0'";
      render(<DerivationPath account={ledgerAccount} goToStep={goToStepMock} />);

      await userEvent.click(screen.getByTestId("custom-path-switch"));

      const customPathInput = screen.getByTestId("custom-path-input");
      fireEvent.change(customPathInput, { target: { value: derivationPath } });
      fireEvent.blur(customPathInput);

      const confirmBtn = screen.getByRole("button", { name: "Continue" });

      await waitFor(() => expect(confirmBtn).toBeEnabled());

      fireEvent.click(confirmBtn);

      await waitFor(() =>
        expect(goToStepMock).toHaveBeenCalledWith({
          type: "restoreLedger",
          account: {
            type: "ledger",
            label: "account label",
            curve: "ed25519",
            derivationPath,
          },
        })
      );
    });

    it.each([
      { curve: "secp256k1", label: "Secp256k1 (tz2)" },
      { curve: "p256", label: "P-256 (tz3)" },
    ] as const)("derives the custom path with the $curve curve", async ({ curve, label }) => {
      const derivationPath = "44'/1729'/0'/0'";
      const expectedSecretKey = await deriveSecretKey(mnemonic1, derivationPath, curve);
      render(<DerivationPath account={mnemonicAccount} goToStep={goToStepMock} />);

      await userEvent.click(screen.getByTestId("advanced-options-toggle"));
      const curveSelect = within(screen.getByTestId("curve-select"));
      await userEvent.click(curveSelect.getByTestId("select-input"));
      await userEvent.click(screen.getByText(label));
      await userEvent.click(screen.getByTestId("custom-path-switch"));

      const customPathInput = screen.getByTestId("custom-path-input");
      fireEvent.change(customPathInput, { target: { value: derivationPath } });
      fireEvent.blur(customPathInput);

      const confirmBtn = screen.getByRole("button", { name: "Continue" });

      await waitFor(() => expect(confirmBtn).toBeEnabled());

      fireEvent.click(confirmBtn);

      await waitFor(() =>
        expect(goToStepMock).toHaveBeenCalledWith({
          type: "masterPassword",
          account: {
            type: "secret_key",
            label: "account label",
            secretKey: expectedSecretKey,
          },
        })
      );
    });
  });
});
