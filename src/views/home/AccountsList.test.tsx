import {
  type MnemonicAccount,
  mockAccountLabel,
  mockImplicitAccount,
  mockLedgerAccount,
  mockMnemonicAccount,
  mockSecretKeyAccount,
} from "@amami/core";
import { mockMultisigWithOperations } from "@amami/multisig";
import {
  type AmamiStore,
  WalletClient,
  accountsActions,
  addTestAccount,
  makeStore,
} from "@amami/state";
import { mockImplicitAddress } from "@amami/tezos";

import { AccountsList } from "./AccountsList";
import { act, fireEvent, render, screen, userEvent, waitFor, within } from "../../mocks/testUtils";
import { offboardKeepingSettings } from "../../utils/offboard";

vi.mock("../../utils/offboard", () => ({
  offboardKeepingSettings: vi.fn(),
}));

const MOCK_FINGERPRINT1 = "mockFin1";
const MOCK_FINGERPRINT2 = "mockFin2";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  vi.spyOn(WalletClient, "getPeers").mockResolvedValue([]);
});

describe("<AccountsList />", () => {
  describe("deleting account", () => {
    it("shows removal message for mnemonic accounts", async () => {
      const user = userEvent.setup();
      const mnemonic = mockMnemonicAccount(0);
      addTestAccount(store, mnemonic);
      addTestAccount(store, mockSecretKeyAccount(1));
      render(<AccountsList />, { store });

      const mnemonicGroup = screen.getByTestId(
        `account-group-Seedphrase ${mnemonic.seedFingerPrint}`
      );
      fireEvent.click(within(mnemonicGroup).getByTestId("popover-cta"));
      await act(() =>
        user.click(within(screen.getByRole("dialog")).getByTestId("popover-remove"))
      );

      expect(within(mnemonicGroup).getByTestId("popover-cta")).toHaveAttribute(
        "aria-expanded",
        "false"
      );

      expect(screen.getByTestId("description")).toHaveTextContent(
        "Are you sure you want to remove all accounts derived from Seedphrase mockPrin?"
      );
    });

    it("removes all accounts linked to a given mnemonic", async () => {
      const user = userEvent.setup();
      restore();
      render(<AccountsList />, { store });

      expect(screen.getAllByTestId(/account-group-seedphrase/i)).toHaveLength(2);
      const seedPhrase1 = screen.getAllByTestId(/account-group-seedphrase/i)[0];

      const cta = within(seedPhrase1).getByTestId(/^popover-cta$/i);
      fireEvent.click(cta);
      await waitFor(() => expect(screen.getByRole("dialog")).toHaveTextContent("Remove"));

      const removeBtn = screen.getByRole("button", { name: /^remove$/i });

      await act(() => user.click(removeBtn));

      expect(
        screen.getByText(
          `Are you sure you want to remove all accounts derived from Seedphrase ${MOCK_FINGERPRINT1}?`
        )
      ).toBeInTheDocument();

      const confirmBtn = screen.getByRole("button", { name: "Remove All" });

      await act(() => user.click(confirmBtn));

      expect(screen.getAllByTestId(/account-group-seedphrase/i)).toHaveLength(1);
      expect(
        screen.queryByText(
          `Are you sure you want to remove all accounts derived from Seedphrase ${MOCK_FINGERPRINT1}?`
        )
      ).not.toBeInTheDocument();
    });

    it("shows offboarding message for last account", async () => {
      const user = userEvent.setup();
      addTestAccount(store, mockMnemonicAccount(0));

      render(<AccountsList />, { store });

      fireEvent.click(screen.getByTestId("popover-cta"));
      await act(() => user.click(screen.getByTestId("popover-remove")));

      expect(screen.getByTestId("description")).toHaveTextContent(
        "Removing all your accounts will off-board you from Amami. " +
        "Your accounts and the recovery phrase stored on this computer will be removed. " +
        "Your contacts and settings will be kept. " +
        "Make sure you have your recovery phrase saved."
      );
    });

    it("shows the Ledger offboarding message for the last Ledger group", async () => {
      const user = userEvent.setup();
      addTestAccount(store, mockLedgerAccount(0));

      render(<AccountsList />, { store });

      fireEvent.click(screen.getByTestId("popover-cta"));
      await act(() => user.click(screen.getByTestId("popover-remove")));

      expect(screen.getByTestId("description")).toHaveTextContent(
        "Removing all your accounts will off-board you from Amami. " +
        "Your accounts will be removed, but the private keys stay on your Ledger device. " +
        "Your contacts and settings will be kept."
      );
    });

    it("cleans up while keeping settings when removing the last group", async () => {
      const user = userEvent.setup();
      addTestAccount(store, mockMnemonicAccount(0));

      render(<AccountsList />, { store });

      fireEvent.click(screen.getByTestId("popover-cta"));
      await act(() => user.click(screen.getByTestId("popover-remove")));
      await act(() =>
        user.click(screen.getByRole("button", { name: "Remove & Off-board" }))
      );

      expect(offboardKeepingSettings).toHaveBeenCalledTimes(1);
    });
  });

  it("opens the account group menu aligned to the end so it opens to the left", () => {
    addTestAccount(store, mockMnemonicAccount(0));
    render(<AccountsList />, { store });

    fireEvent.click(screen.getByTestId("popover-cta"));

    const positioner = screen.getByRole("dialog").parentElement;
    expect(positioner).toHaveAttribute("data-placement", "bottom-end");
    expect(positioner).toHaveStyle({ position: "fixed" });
  });

  it("doesn't display hidden accounts", () => {
    const mnemonic = mockMnemonicAccount(0);
    const secretKey = mockSecretKeyAccount(1);
    addTestAccount(store, mnemonic);
    addTestAccount(store, secretKey);
    store.dispatch(accountsActions.setAccountHidden({ pkh: secretKey.address.pkh, hidden: true }));

    render(<AccountsList />, { store });

    expect(screen.getAllByTestId("account-tile-container")).toHaveLength(1);
    expect(screen.getByText(mnemonic.label)).toBeInTheDocument();
    expect(screen.queryByText(secretKey.label)).not.toBeInTheDocument();
  });

  it("hides account groups with no visible accounts", () => {
    const mnemonic1 = mockMnemonicAccount(0);
    const mnemonic2 = mockMnemonicAccount(1);
    addTestAccount(store, mnemonic1);
    addTestAccount(store, mnemonic2);
    store.dispatch(
      accountsActions.setAccountHidden({ pkh: mnemonic1.address.pkh, hidden: true })
    );
    store.dispatch(
      accountsActions.setAccountHidden({ pkh: mnemonic2.address.pkh, hidden: true })
    );

    render(<AccountsList />, { store });

    expect(screen.queryAllByTestId(/account-group-seedphrase/i)).toHaveLength(0);
    expect(screen.queryAllByTestId("account-tile-container")).toHaveLength(0);
  });

  it("displays accounts in store with label and formated pkh", () => {
    addTestAccount(store, mockMnemonicAccount(0));
    addTestAccount(store, mockMnemonicAccount(1));
    addTestAccount(store, mockMnemonicAccount(2));

    render(<AccountsList />, { store });

    const results = screen.getAllByTestId("account-tile-container");
    expect(results).toHaveLength(3);

    results.forEach((result, i) => {
      const { getByTestId } = within(result);
      const identifiers = getByTestId("account-identifier");

      expect(identifiers).toHaveTextContent(mockAccountLabel(i));
      expect(identifiers).toHaveTextContent(mockImplicitAddress(i).pkh);
    });
  });

  it("displays mnemonic groups and multisig accounts", () => {
    restore();
    render(<AccountsList />, { store });
    expect(screen.getAllByTestId("account-tile-container")).toHaveLength(5);
    expect(screen.getAllByTestId(/group-title/)).toHaveLength(3);

    const seedPhrase1 = screen.getByTestId(`account-group-Seedphrase ${MOCK_FINGERPRINT1}`);
    expect(within(seedPhrase1).getAllByTestId("account-tile-container")).toHaveLength(2);
    expect(seedPhrase1).toHaveTextContent(`Seedphrase ${MOCK_FINGERPRINT1}`);
    expect(seedPhrase1).toHaveTextContent("Mnemonic 1.1");
    expect(seedPhrase1).toHaveTextContent("Mnemonic 1.2");

    const seedPhrase2 = screen.getByTestId(`account-group-Seedphrase ${MOCK_FINGERPRINT2}`);
    expect(within(seedPhrase2).getAllByTestId("account-tile-container")).toHaveLength(1);
    expect(seedPhrase2).toHaveTextContent(`Seedphrase ${MOCK_FINGERPRINT2}`);
    expect(seedPhrase2).toHaveTextContent("Mnemonic 2");

    const multisigAccounts = screen.getByTestId(/account-group-multisig/i);
    expect(within(multisigAccounts).getAllByTestId("account-tile-container")).toHaveLength(2);
    expect(multisigAccounts).toHaveTextContent(/multisig account 0/i);
    expect(multisigAccounts).toHaveTextContent(/multisig account 1/i);
  });

  it("orders normal, ledger and multisig groups", () => {
    addTestAccount(store, mockMnemonicAccount(1, { seedFingerPrint: "normal-fp" }));
    addTestAccount(store, mockLedgerAccount(3));
    addTestAccount(store, mockSecretKeyAccount(2));
    addTestAccount(store, mockMultisigWithOperations(2));
    render(<AccountsList />, { store });

    const labels = screen
      .getAllByTestId("group-title")
      .map(element => element.getAttribute("aria-label"));

    expect(labels).toEqual([
      "Seedphrase normal-f",
      "Secret key accounts",
      "Ledger accounts",
      "Multisig accounts",
    ]);
  });

  it("shows ledger accounts just before multisig accounts", () => {
    addTestAccount(store, mockMnemonicAccount(0));
    addTestAccount(store, mockLedgerAccount(1));
    addTestAccount(store, mockSecretKeyAccount(2));
    addTestAccount(store, mockMultisigWithOperations(3));
    render(<AccountsList />, { store });

    const titles = screen.getAllByTestId("group-title").map(element => element.textContent);

    expect(titles.slice(-2)).toEqual(["Ledger accounts", "Multisig accounts"]);
  });
});

const restore = () => {
  store.dispatch(
    accountsActions.addMnemonicAccounts({
      seedFingerprint: MOCK_FINGERPRINT1,
      accounts: [
        mockImplicitAccount(0, "mnemonic", MOCK_FINGERPRINT1, "Mnemonic 1.1"),
        mockImplicitAccount(1, "mnemonic", MOCK_FINGERPRINT1, "Mnemonic 1.2"),
      ] as MnemonicAccount[],
      encryptedMnemonic: { mock: "encrypted 1" } as any,
    })
  );
  store.dispatch(
    accountsActions.addMnemonicAccounts({
      seedFingerprint: MOCK_FINGERPRINT2,
      accounts: [
        mockImplicitAccount(4, "mnemonic", MOCK_FINGERPRINT2, "Mnemonic 2"),
      ] as MnemonicAccount[],
      encryptedMnemonic: { mock: "encrypted 2" } as any,
    })
  );

  addTestAccount(store, mockMultisigWithOperations(0));
  addTestAccount(store, mockMultisigWithOperations(1));
};
