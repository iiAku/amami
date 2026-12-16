import {
  type Account,
  mockBlsSecretKeyAccount,
  mockLedgerAccount,
  mockMnemonicAccount,
  mockMultisigAccount,
  mockNativeMultisigAccount,
  mockSecretKeyAccount,
} from "@amami/core";
import { Dialog, Portal } from "@amami/components";
import {
  mockBlsAddress,
  mockBlsAddressB,
  mockBlsProof,
  mockBlsProofB,
  mockBlsPublicKey,
  mockBlsPublicKeyB,
  mockImplicitAddress,
  truncateMiddle,
} from "@amami/tezos";

import { AccountInfoModal } from "./AccountInfoModal";
import { render, screen, userEvent } from "../../../mocks/testUtils";

const renderModal = (account: Account) =>
  render(
    <Dialog.Root open={true}>
      <Portal>
        <AccountInfoModal account={account} />
      </Portal>
    </Dialog.Root>
  );

describe("<AccountInfoModal />", () => {
  describe.each([mockLedgerAccount(0), mockMnemonicAccount(1)])(
    "for $type account",
    account => {
      it("renders derivation and public key information", () => {
        renderModal(account);

        expect(screen.getByText("Public Info")).toBeVisible();
        expect(screen.getByText("Template")).toBeVisible();
        expect(screen.getByText(account.derivationPathTemplate!)).toBeVisible();
        expect(screen.getByText("Path")).toBeVisible();
        expect(screen.getByText(account.derivationPath)).toBeVisible();
        expect(screen.getByText("Type (Curve)")).toBeVisible();
        expect(screen.getByText(account.curve)).toBeVisible();
        expect(screen.getByTestId("account-public-key")).toHaveTextContent(
          truncateMiddle(account.pk, 36)
        );
        expect(screen.getByRole("button", { name: "Copy public key" })).toBeVisible();
        expect(
          screen.getByRole("button", { name: "Copy derivation template" })
        ).toBeVisible();
        expect(screen.getByRole("button", { name: "Copy derivation path" })).toBeVisible();
        expect(screen.queryByText("Proof of possession")).not.toBeInTheDocument();
      });

      it("skips template when it's absent", () => {
        renderModal({ ...account, derivationPathTemplate: undefined } as Account);

        expect(screen.queryByText("Template")).not.toBeInTheDocument();
        expect(screen.getByText("Path")).toBeVisible();
        expect(screen.getByText(account.derivationPath)).toBeVisible();
        expect(screen.getByText("Type (Curve)")).toBeVisible();
        expect(screen.getByText(account.curve)).toBeVisible();
        expect(screen.getByTestId("account-public-key")).toHaveTextContent(
          truncateMiddle(account.pk, 36)
        );
      });
    }
  );

  describe.each([
    ["tz1", { ...mockSecretKeyAccount(0), curve: "ed25519" as const }],
    ["tz2", { ...mockSecretKeyAccount(1), curve: "secp256k1" as const }],
    ["tz3", { ...mockSecretKeyAccount(2), curve: "p256" as const }],
  ])("for %s account", (_, account) => {
    it("renders the curve and public key without a proof", () => {
      renderModal(account);

      expect(screen.getByText("Type (Curve)")).toBeVisible();
      expect(screen.getByText(account.curve)).toBeVisible();
      expect(screen.getByTestId("account-public-key")).toHaveTextContent(
          truncateMiddle(account.pk, 36)
        );
      expect(screen.getByRole("button", { name: "Copy public key" })).toBeVisible();
      expect(screen.queryByText("Proof of possession")).not.toBeInTheDocument();
    });
  });

  it("renders the proof of possession for BLS accounts", () => {
    const account = mockBlsSecretKeyAccount("BLS Account");
    renderModal(account);

    expect(screen.getByText("Proof of possession")).toBeVisible();
    expect(screen.getByTestId("account-public-key")).toHaveTextContent(
      truncateMiddle(mockBlsPublicKey, 36)
    );
    expect(screen.getByTestId("account-proof")).toHaveTextContent(
      truncateMiddle(mockBlsProof, 36)
    );
    expect(screen.getByRole("button", { name: "Copy proof of possession" })).toBeVisible();
  });

  it("renders the aggregate key, reveal proof and all participants for a native multisig", () => {
    const account = mockNativeMultisigAccount(0, { proof: mockBlsProof });
    renderModal(account);

    expect(screen.getByTestId("multisig-public-key")).toHaveTextContent(
      truncateMiddle(mockBlsPublicKey, 36)
    );
    expect(screen.getByTestId("multisig-reveal-proof")).toHaveTextContent(
      truncateMiddle(mockBlsProof, 36)
    );
    expect(screen.getByTestId("multisig-scheme")).toHaveTextContent("N-of-N");
    expect(screen.getByTestId("multisig-threshold")).toHaveTextContent("2 of 2");

    expect(screen.getByTestId("participant-0-address")).toHaveTextContent(
      mockBlsAddress().pkh
    );
    expect(screen.getByTestId("participant-0-public-key")).toHaveTextContent(
      truncateMiddle(mockBlsPublicKey, 36)
    );
    expect(screen.getByTestId("participant-0-proof")).toHaveTextContent(
      truncateMiddle(mockBlsProof, 36)
    );
    expect(screen.getByTestId("participant-1-address")).toHaveTextContent(
      mockBlsAddressB().pkh
    );
    expect(screen.getByTestId("participant-1-public-key")).toHaveTextContent(
      truncateMiddle(mockBlsPublicKeyB, 36)
    );
    expect(screen.getByTestId("participant-1-proof")).toHaveTextContent(
      truncateMiddle(mockBlsProofB, 36)
    );
    expect(
      screen.getByRole("button", { name: "Copy participant 1 public key" })
    ).toBeVisible();
  });

  it("truncates public keys to 36 characters and copies the full value", async () => {
    const user = userEvent.setup();
    const account = mockBlsSecretKeyAccount("BLS Account");
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    renderModal(account);

    const keyRow = screen.getByTestId("account-public-key");
    expect(keyRow).toHaveTextContent(truncateMiddle(account.pk, 36));
    expect(keyRow).not.toHaveTextContent(account.pk);
    expect(screen.getByTitle(account.pk)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Copy public key" }));

    expect(writeText).toHaveBeenCalledWith(account.pk);
  });

  it("truncates proofs to 36 characters and copies the full proof", async () => {
    const user = userEvent.setup();
    const account = mockBlsSecretKeyAccount("BLS Account");
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    renderModal(account);

    const proofRow = screen.getByTestId("account-proof");
    expect(proofRow).toHaveTextContent(truncateMiddle(mockBlsProof, 36));
    expect(proofRow).not.toHaveTextContent(mockBlsProof);

    await user.click(screen.getByRole("button", { name: "Copy proof of possession" }));

    expect(writeText).toHaveBeenCalledWith(mockBlsProof);
  });

  it("indicates when the reveal proof has not been collected yet", () => {
    renderModal(mockNativeMultisigAccount(0));

    expect(screen.getByTestId("multisig-reveal-proof")).toHaveTextContent(
      "Not collected yet"
    );
  });

  it("renders the threshold and approvers for a contract multisig", () => {
    const signers = [mockImplicitAddress(0), mockImplicitAddress(1)];
    renderModal({ ...mockMultisigAccount(0, signers), threshold: 2 });

    expect(screen.getByTestId("contract-threshold")).toHaveTextContent("2 of 2");
    expect(screen.getByTestId("approver-0")).toHaveTextContent(signers[0].pkh);
    expect(screen.getByTestId("approver-1")).toHaveTextContent(signers[1].pkh);
    expect(screen.getByRole("button", { name: "Copy approver 1 address" })).toBeVisible();
  });
});
