import {
  mockLedgerAccount,
  mockMnemonicAccount,
  mockMultisigAccount,
} from "@amami/core";
import { type AmamiStore, addTestAccount, makeStore } from "@amami/state";

import { AccountTileIcon } from "./AccountTileIcon";
import { render, screen } from "../../mocks/testUtils";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("<AccountTileIcon />", () => {
  it.each(["mnemonic", "secret_key"])("displays the %s icon", () => {
    render(<AccountTileIcon account={mockMnemonicAccount(0)} size="sm" />, { store });
    expect(screen.getByTestId("identicon")).toBeVisible();
  });

  it.each([
    ["xl", "72px"],
    ["lg", "48px"],
    ["sm", "30px"],
  ] as const)("fills the %s identicon container", (size, expectedSize) => {
    render(<AccountTileIcon account={mockMnemonicAccount(0)} size={size} />, { store });

    const icon = screen.getByTestId("identicon");
    expect(icon).toHaveStyle({ width: expectedSize, height: expectedSize });
    expect(icon).toHaveClass("object-cover");
  });

  it("stretches an identicon to its container height", () => {
    render(<AccountTileIcon account={mockMnemonicAccount(0)} size="xl" stretch />, { store });

    expect(screen.getByTestId("identicon")).toHaveStyle({
      width: "100%",
      height: "100%",
    });
  });

  it("displays the ledger icon", () => {
    const account = mockLedgerAccount(0);
    addTestAccount(store, account);

    render(<AccountTileIcon account={account} size="sm" />, { store });

    expect(screen.getByTestId("ledger-icon")).toBeVisible();
  });

  it("displays the multisig icon", () => {
    const account = mockMultisigAccount(0);
    addTestAccount(store, account);

    render(<AccountTileIcon account={account} size="sm" />, { store });

    expect(screen.getByTestId("key-icon")).toBeVisible();
  });

  it.each([
    ["ledger", mockLedgerAccount(0), "ledger-icon"],
    ["multisig", mockMultisigAccount(0), "key-icon"],
  ] as const)("overlays the %s icon on the wallet identicon", (_, account, testId) => {
    addTestAccount(store, account);

    render(<AccountTileIcon account={account} size="sm" />, { store });

    expect(screen.getByTestId("identicon")).toBeVisible();
    expect(screen.getByTestId(testId).parentElement).toHaveClass(
      "rounded-br-xs",
      "bg-gray-900"
    );
  });
});
