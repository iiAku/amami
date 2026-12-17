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
import { MAINNET } from "@amami/tezos";

import { RenameRemoveMenuSwitch } from "./RenameRemoveMenuSwitch";
import { NativeMultisigProofModal } from "../SendFlow/Multisig/NativeMultisigProofModal";
import { NativeMultisigProofRequestModal } from "../SendFlow/Multisig/NativeMultisigProofRequestModal";
import { NativeMultisigSigningRequestModal } from "../SendFlow/Multisig/NativeMultisigSigningRequestModal";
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

  it("offers collecting the reveal proof for native multisigs without local proof", async () => {
    const user = userEvent.setup();
    const account = mockNativeMultisigAccount(0, { proof: undefined });
    dynamicModalContextMock.openWith.mockClear();

    render(<RenameRemoveMenuSwitch account={account} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    await act(() => user.click(screen.getByText("Collect reveal proof")));

    expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
      <NativeMultisigProofModal account={account} />,
      { size: "sm" }
    );
  });

  it("does not offer collecting the reveal proof when the local proof exists", async () => {
    const user = userEvent.setup();
    const account = mockNativeMultisigAccount(0, { proof: "BLsigProof" });

    render(<RenameRemoveMenuSwitch account={account} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));

    expect(screen.queryByText("Collect reveal proof")).not.toBeInTheDocument();
  });

  it("offers sign reveal proof for tz4 accounts", async () => {
    const user = userEvent.setup();
    const account = mockBlsSecretKeyAccount("BLS One");
    dynamicModalContextMock.openWith.mockClear();

    render(<RenameRemoveMenuSwitch account={account} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    await act(() => user.click(screen.getByText("Sign reveal proof")));

    expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
      <NativeMultisigProofRequestModal account={account} />
    );
  });

  it("offers sign operation request for tz4 accounts", async () => {
    const user = userEvent.setup();
    const account = mockBlsSecretKeyAccount("BLS One");
    dynamicModalContextMock.openWith.mockClear();

    render(<RenameRemoveMenuSwitch account={account} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));
    await act(() => user.click(screen.getByText("Sign operation request")));

    expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
      <NativeMultisigSigningRequestModal account={account} />
    );
  });

  it("does not offer sign reveal proof for non-BLS accounts", async () => {
    const user = userEvent.setup();
    const account = mockSecretKeyAccount(0);

    render(<RenameRemoveMenuSwitch account={account} />, { store });

    await act(() => user.click(screen.getByTestId("popover-cta")));

    expect(screen.queryByText("Sign reveal proof")).not.toBeInTheDocument();
    expect(screen.queryByText("Sign operation request")).not.toBeInTheDocument();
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
