import { mockMnemonicAccount } from "@amami/core";
import { type AmamiStore, addTestAccount, generateBlsAccount, makeStore } from "@amami/state";
import { mnemonic1 } from "@amami/test-utils";

import { MasterPassword } from "./MasterPassword";
import { act, render, screen, userEvent, waitFor } from "../../../mocks/testUtils";

const PASSWORD = "Qwerty123123!23vcxz";

const onClose = vi.fn(() => { });

const account = mockMnemonicAccount(0);

const fixture = () => {
  const account = {
    type: "mnemonic" as const,
    mnemonic: mnemonic1,
    label: "Some Account",
    derivationPathTemplate: "any",
  };
  return <MasterPassword account={account} onClose={onClose} />;
};

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  onClose.mockClear();
});

describe("<MasterPassword />", () => {
  test("Display set password", () => {
    render(fixture(), { store });

    expect(screen.getByTestId("confirmation")).toBeInTheDocument();
  });

  test("Display enter password", () => {
    addTestAccount(store, account);
    render(fixture(), { store });

    expect(screen.getByTestId("confirmation")).toBeInTheDocument();
  });

  test("generates a tz4 account and navigates to the backup step", async () => {
    const user = userEvent.setup();
    const goToStep = vi.fn();
    render(
      <MasterPassword
        account={{ type: "generated_tz4", label: "tz4 Address" }}
        goToStep={goToStep}
        onClose={onClose}
      />,
      { store }
    );

    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await act(() => user.type(screen.getByTestId("confirmation"), PASSWORD));
    await act(() => user.click(screen.getByRole("button", { name: "Submit" })));

    await waitFor(() =>
      expect(goToStep).toHaveBeenCalledWith({
        type: "showTz4Backup",
        secretKey: expect.stringMatching(/^BLsk/),
      })
    );
    expect(store.getState().accounts.items).toEqual([
      expect.objectContaining({
        type: "secret_key",
        curve: "bls",
        label: "tz4 Address",
      }),
    ]);
    expect(onClose).not.toHaveBeenCalled();
  });

  test("uses the existing master password when accounts already exist", async () => {
    await store.dispatch(generateBlsAccount({ label: "Existing", password: PASSWORD }));
    const user = userEvent.setup();
    const goToStep = vi.fn();
    render(
      <MasterPassword
        account={{ type: "generated_tz4", label: "Second tz4" }}
        goToStep={goToStep}
        onClose={onClose}
      />,
      { store }
    );

    expect(screen.queryByTestId("confirmation")).not.toBeInTheDocument();
    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await act(() => user.click(screen.getByRole("button", { name: "Submit" })));

    await waitFor(() => expect(goToStep).toHaveBeenCalledWith({
      type: "showTz4Backup",
      secretKey: expect.stringMatching(/^BLsk/),
    }));
    expect(store.getState().accounts.items).toHaveLength(2);
    expect(store.getState().accounts.items[1]).toEqual(
      expect.objectContaining({
        label: "Second tz4",
        type: "secret_key",
        curve: "bls",
      })
    );
    expect(onClose).not.toHaveBeenCalled();
  });
});
