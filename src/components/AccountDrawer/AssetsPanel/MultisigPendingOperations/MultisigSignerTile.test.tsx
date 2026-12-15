import { mockImplicitAccount, mockMnemonicAccount, mockMultisigAccount } from "@amami/core";
import { multisigPendingOpsFixtures } from "@amami/multisig";
import { type AmamiStore, addTestAccount, makeStore } from "@amami/state";

import { MultisigSignerTile } from "./MultisigSignerTile";
import { render, screen } from "../../../../mocks/testUtils";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

const signer = mockMnemonicAccount(0);

describe("<MultisigSignerTile />", () => {
  beforeEach(() => addTestAccount(store, signer));

  it("displays the action button", () => {
    render(
      <MultisigSignerTile
        operation={multisigPendingOpsFixtures[0]}
        pendingApprovals={1}
        sender={mockMultisigAccount(0)}
        signerAddress={signer.address}
      />,
      { store }
    );
    expect(screen.getByTestId("multisig-signer-button")).toBeVisible();
  });

  it("displays the signer identity", () => {
    render(
      <MultisigSignerTile
        operation={multisigPendingOpsFixtures[0]}
        pendingApprovals={1}
        sender={mockMultisigAccount(0)}
        signerAddress={signer.address}
      />,
      { store }
    );
    expect(screen.getByText(signer.label)).toBeVisible();
  });

  it("should display a button for non-pending operation with signer included in the account", () => {
    render(
      <MultisigSignerTile
        operation={multisigPendingOpsFixtures[0]}
        pendingApprovals={0}
        sender={mockMultisigAccount(0)}
        signerAddress={signer.address}
      />,
      { store }
    );
    expect(screen.getByTestId("multisig-signer-button")).toBeInTheDocument();
  });

  it("should hide button for pending operation with signers included in the account that already approved", () => {
    render(
      <MultisigSignerTile
        operation={{ ...multisigPendingOpsFixtures[0], approvals: [signer.address] }}
        pendingApprovals={1}
        sender={mockMultisigAccount(0)}
        signerAddress={signer.address}
      />,
      { store }
    );
    expect(screen.queryByTestId("multisig-signer-button")).not.toBeInTheDocument();
  });

  it("should hide button for operation with signers not in the account", () => {
    const account = { ...mockMultisigAccount(0), signers: [mockImplicitAccount(1).address] };
    render(
      <MultisigSignerTile
        operation={multisigPendingOpsFixtures[0]}
        pendingApprovals={1}
        sender={account}
        signerAddress={mockImplicitAccount(1).address}
      />,
      { store }
    );
    expect(screen.queryByTestId("multisig-signer-button")).not.toBeInTheDocument();
  });
});
