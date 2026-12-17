import {
  makeAccountOperations,
  mockBlsSecretKeyAccount,
  mockLedgerAccount,
  mockMnemonicAccount,
  mockMultisigAccount,
  mockNativeMultisigAccount,
  mockSecretKeyAccount,
  mockTezOperation,
  rawAccountFixture,
} from "@amami/core";
import {
  type AmamiStore,
  WalletClient,
  addTestAccount,
  assetsActions,
  batchesActions,
  makeStore,
  mockToast,
} from "@amami/state";
import {
  MAINNET,
  mockBlsAddressB,
  mockBlsProofB,
  mockBlsPublicKeyB,
} from "@amami/tezos";

import { RenameRemoveMenuSwitch } from "./RenameRemoveMenuSwitch";
import { NativeMultisigRequestWizardModal } from "../SendFlow/Multisig/Wizard/NativeMultisigRequestWizardModal";
import { NativeMultisigReadyModal } from "../SendFlow/Multisig/Wizard/NativeMultisigReadyModal";
import { NativeMultisigSetupWizardModal } from "../SendFlow/Multisig/Wizard/NativeMultisigSetupWizardModal";
import { AccountInfoModal } from "./AccountInfo/AccountInfoModal";
import {
  act,
  dynamicModalContextMock,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../mocks/testUtils";
import { offboardKeepingSettings } from "../../utils/offboard";

vi.mock("../../utils/offboard", () => ({
  offboardKeepingSettings: vi.fn(),
}));

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  vi.spyOn(WalletClient, "getPeers").mockResolvedValue([]);
});

describe("<RenameRemoveMenuSwitch />", () => {
  it("shows removal message", async () => {
    const user = userEvent.setup();
    const secretKey = mockSecretKeyAccount(1);
    addTestAccount(store, mockMnemonicAccount(0));
    addTestAccount(store, secretKey);
    render(<RenameRemoveMenuSwitch account={secretKey} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    await act(() => user.click(screen.getByTestId("popover-remove")));

    expect(screen.getByTestId("description")).toHaveTextContent(
      "Are you sure you want to remove this account?"
    );
  });

  it("shows offboarding message for last account", async () => {
    const user = userEvent.setup();
    const secretKey = mockSecretKeyAccount(0);
    addTestAccount(store, secretKey);
    render(<RenameRemoveMenuSwitch account={secretKey} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    await act(() => user.click(screen.getByTestId("popover-remove")));

    expect(screen.getByTestId("description")).toHaveTextContent(
      "Removing your last account will off-board you from Amami. " +
      "Your account and the secret key stored on this computer will be removed. " +
      "Your contacts and settings will be kept. " +
      "Make sure you have your secret key saved."
    );
  });

  it("shows the Ledger offboarding message for the last account", async () => {
    const user = userEvent.setup();
    const ledger = mockLedgerAccount(0);
    addTestAccount(store, ledger);
    render(<RenameRemoveMenuSwitch account={ledger} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    await act(() => user.click(screen.getByTestId("popover-remove")));

    expect(screen.getByTestId("description")).toHaveTextContent(
      "Removing your last account will off-board you from Amami. " +
      "Your account will be removed, but the private key stays on your Ledger device. " +
      "Your contacts and settings will be kept."
    );
  });

  it("hides an account and closes the drawer", async () => {
    const user = userEvent.setup();
    const secretKey = mockSecretKeyAccount(1);
    addTestAccount(store, mockMnemonicAccount(0));
    addTestAccount(store, secretKey);
    const onCloseDrawer = vi.fn();

    render(<RenameRemoveMenuSwitch account={secretKey} onCloseDrawer={onCloseDrawer} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    await act(() => user.click(screen.getByTestId("popover-hide")));

    expect(store.getState().accounts.hiddenAccounts).toEqual([secretKey.address.pkh]);
    expect(onCloseDrawer).toHaveBeenCalled();
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Account hidden" })
    );
  });

  it("hides multisig accounts", async () => {
    const user = userEvent.setup();
    const multisig = mockMultisigAccount(2);
    addTestAccount(store, mockMnemonicAccount(0));
    addTestAccount(store, multisig);

    render(<RenameRemoveMenuSwitch account={multisig} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    await act(() => user.click(screen.getByTestId("popover-hide")));

    expect(store.getState().accounts.hiddenAccounts).toEqual([multisig.address.pkh]);
  });

  it("doesn't offer hiding the last visible account", async () => {
    const user = userEvent.setup();
    const secretKey = mockSecretKeyAccount(0);
    addTestAccount(store, secretKey);

    render(<RenameRemoveMenuSwitch account={secretKey} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));

    expect(screen.queryByText("Hide")).not.toBeInTheDocument();
  });

  it.each([
    mockLedgerAccount(0),
    mockMnemonicAccount(1),
    mockSecretKeyAccount(0),
    mockMultisigAccount(0),
    mockNativeMultisigAccount(0),
  ])("opens public info from the menu for $type accounts", async account => {
    const user = userEvent.setup();
    dynamicModalContextMock.openWith.mockClear();

    render(<RenameRemoveMenuSwitch account={account} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    await act(() => user.click(screen.getByText("Public info")));

    expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
      <AccountInfoModal account={account} />
    );
  });

  it("offers continuing setup for incomplete native multisigs", async () => {
    const user = userEvent.setup();
    const account = mockNativeMultisigAccount(0, { proof: undefined });
    dynamicModalContextMock.openWith.mockClear();

    render(<RenameRemoveMenuSwitch account={account} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    await act(() => user.click(screen.getByTestId("popover-continue-setup")));

    expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
      <NativeMultisigSetupWizardModal initialAccount={account} />,
      { size: "md" }
    );
  });

  it("does not offer continuing setup when the multisig is complete", async () => {
    const user = userEvent.setup();
    const account = mockNativeMultisigAccount(0, { proof: "BLsigProof" });

    render(<RenameRemoveMenuSwitch account={account} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));

    expect(screen.queryByTestId("popover-continue-setup")).not.toBeInTheDocument();
  });

  it("offers sharing ready JSON for complete native multisigs", async () => {
    const user = userEvent.setup();
    const account = mockNativeMultisigAccount(0, { proof: "BLsigProof" });
    dynamicModalContextMock.openWith.mockClear();

    render(<RenameRemoveMenuSwitch account={account} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    const shareFinalProof = screen.getByTestId("popover-share-ready-json");
    expect(shareFinalProof).toHaveTextContent("Final proof");
    await act(() => user.click(shareFinalProof));

    expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
      <NativeMultisigReadyModal account={account} />,
      { size: "md" }
    );
  });

  it("does not offer sharing ready JSON without proof", async () => {
    const user = userEvent.setup();
    const account = mockNativeMultisigAccount(0, { proof: undefined });

    render(<RenameRemoveMenuSwitch account={account} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    expect(screen.queryByTestId("popover-share-ready-json")).not.toBeInTheDocument();
  });

  it("offers signing multisig requests for tz4 accounts", async () => {
    const user = userEvent.setup();
    const account = mockBlsSecretKeyAccount("BLS One");
    dynamicModalContextMock.openWith.mockClear();

    render(<RenameRemoveMenuSwitch account={account} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    const signRequest = screen.getByTestId("popover-sign-multisig-request");
    expect(signRequest).toHaveTextContent("Sign request");
    await act(() => user.click(signRequest));

    expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
      <NativeMultisigRequestWizardModal
        preferredPkh={account.address.pkh}
        role="participant"
      />,
      { size: "lg" }
    );
  });

  it("offers signing requests for native multisigs with a local tz4 signer", async () => {
    const user = userEvent.setup();
    const account = mockNativeMultisigAccount(0);
    const signer = mockBlsSecretKeyAccount("BLS Two", {
      address: mockBlsAddressB(),
      pk: mockBlsPublicKeyB,
      proof: mockBlsProofB,
    });
    addTestAccount(store, signer);
    dynamicModalContextMock.openWith.mockClear();

    render(<RenameRemoveMenuSwitch account={account} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    const signRequest = screen.getByTestId("popover-sign-multisig-request");
    expect(signRequest).toBeEnabled();
    expect(signRequest).toHaveTextContent("Sign request");
    await act(() => user.click(signRequest));

    expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
      <NativeMultisigRequestWizardModal
        preferredPkh={signer.address.pkh}
        role="participant"
      />,
      { size: "lg" }
    );
  });

  it("disables signing requests for native multisigs without a local tz4 signer", async () => {
    const user = userEvent.setup();
    const account = mockNativeMultisigAccount(0);
    dynamicModalContextMock.openWith.mockClear();

    render(<RenameRemoveMenuSwitch account={account} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    const signRequest = screen.getByTestId("popover-sign-multisig-request");
    expect(signRequest).toBeDisabled();
    expect(signRequest).toHaveAttribute(
      "title",
      "Import a tz4 account that is a signer in this multisig to sign requests."
    );
    await act(() => user.click(signRequest));
    expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
  });

  it("does not offer signing requests for contract multisigs", async () => {
    const user = userEvent.setup();
    const account = mockMultisigAccount(0);

    render(<RenameRemoveMenuSwitch account={account} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    expect(screen.queryByTestId("popover-sign-multisig-request")).not.toBeInTheDocument();
  });

  it("does not offer signing multisig requests for non-BLS accounts", async () => {
    const user = userEvent.setup();
    const account = mockSecretKeyAccount(0);

    render(<RenameRemoveMenuSwitch account={account} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));

    expect(screen.queryByTestId("popover-sign-multisig-request")).not.toBeInTheDocument();
  });

  it("removes a native multisig and cleans up its dependencies", async () => {
    const user = userEvent.setup();
    const native = mockNativeMultisigAccount(0, { proof: undefined });
    addTestAccount(store, native);
    store.dispatch(
      batchesActions.add({
        operations: makeAccountOperations(native, undefined, [mockTezOperation(0)]),
        network: MAINNET,
      })
    );
    store.dispatch(
      assetsActions.updateAccountStates([
        rawAccountFixture({
          address: native.address.pkh,
          balance: 100,
          stakedBalance: 0,
          unstakedBalance: 0,
          delegate: null,
        }),
      ])
    );
    render(<RenameRemoveMenuSwitch account={native} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    await act(() => user.click(screen.getByTestId("popover-remove")));
    await act(() => user.click(screen.getByRole("button", { name: "Remove Account" })));

    await waitFor(() => expect(store.getState().multisigs.items).toEqual([]));
    expect(store.getState().assets.accountStates[native.address.pkh]).toBeUndefined();
    expect(store.getState().batches[MAINNET.name]).toEqual([]);
  });

  it("cleans up while keeping settings when removing the last account", async () => {
    const user = userEvent.setup();
    const secretKey = mockSecretKeyAccount(0);
    addTestAccount(store, secretKey);
    render(<RenameRemoveMenuSwitch account={secretKey} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    await act(() => user.click(screen.getByTestId("popover-remove")));
    await act(() => user.click(screen.getByRole("button", { name: "Remove & Off-board" })));

    expect(offboardKeepingSettings).toHaveBeenCalledTimes(1);
  });

  it.each([mockSecretKeyAccount(0), mockLedgerAccount(0)])(
    "removes only the $type account",
    async account => {
      const allAccounts = [mockSecretKeyAccount(0), mockLedgerAccount(1), mockMnemonicAccount(2)];
      allAccounts.forEach(account => addTestAccount(store, account));
      const user = userEvent.setup();

      render(<RenameRemoveMenuSwitch account={account} />, { store });

      expect(store.getState().accounts.items).toEqual(allAccounts);

      await act(() => user.click(screen.getByTestId("popover-cta")));
      await act(() => user.click(screen.getByTestId("popover-remove")));
      await act(() => user.click(screen.getByRole("button", { name: "Remove Account" })));

      expect(store.getState().accounts.items).toEqual(
        allAccounts.filter(acc => acc.address.pkh !== account.address.pkh)
      );
    }
  );
});
