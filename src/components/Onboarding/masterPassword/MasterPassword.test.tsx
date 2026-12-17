import { mockMnemonicAccount } from "@amami/core";
import {
  type AmamiStore,
  addTestAccount,
  makeStore,
  mockToast,
  restoreFromSecretKey,
} from "@amami/state";
import { mnemonic1 } from "@amami/test-utils";
import { mockBlsSecretKey } from "@amami/tezos";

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
    curve: "ed25519" as const,
  };
  return <MasterPassword account={account} onClose={onClose} />;
};

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  onClose.mockClear();
  mockToast.mockClear();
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

  test.each([
    { curve: "ed25519" as const, prefix: "tz1" },
    { curve: "secp256k1" as const, prefix: "tz2" },
    { curve: "p256" as const, prefix: "tz3" },
  ])("restores a mnemonic account with the $curve curve", async ({ curve, prefix }) => {
    vi.mocked(global.fetch).mockResolvedValue({
      json: () => Promise.resolve({ type: "empty" }),
    } as Response);
    const user = userEvent.setup();
    render(
      <MasterPassword
        account={{
          type: "mnemonic",
          mnemonic: mnemonic1,
          label: "Some Account",
          derivationPathTemplate: "44'/1729'/?'/0'",
          curve,
        }}
        onClose={onClose}
      />,
      { store }
    );

    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await act(() => user.type(screen.getByTestId("confirmation"), PASSWORD));
    await act(() => user.click(screen.getByRole("button", { name: "Submit" })));

    await waitFor(() => expect(store.getState().accounts.items).toHaveLength(1));
    expect(store.getState().accounts.items[0]).toEqual(
      expect.objectContaining({
        type: "mnemonic",
        curve,
        address: expect.objectContaining({
          pkh: expect.stringMatching(new RegExp(`^${prefix}`)),
        }),
      })
    );
    expect(onClose).toHaveBeenCalled();
  });

  test("prepares a tz4 account and navigates to the backup step without persisting", async () => {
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
        account: expect.objectContaining({
          type: "secret_key",
          curve: "bls",
          label: "tz4 Address",
        }),
        encryptedSecretKey: expect.objectContaining({
          data: expect.any(String),
        }),
      })
    );
    expect(store.getState().accounts.items).toEqual([]);
    expect(store.getState().accounts.secretKeys).toEqual({});
    expect(onClose).not.toHaveBeenCalled();
  });

  test("uses the existing master password when accounts already exist", async () => {
    await store.dispatch(
      restoreFromSecretKey({ secretKey: mockBlsSecretKey, label: "Existing", password: PASSWORD })
    );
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

    await waitFor(() =>
      expect(goToStep).toHaveBeenCalledWith({
        type: "showTz4Backup",
        secretKey: expect.stringMatching(/^BLsk/),
        account: expect.objectContaining({
          label: "Second tz4",
          type: "secret_key",
          curve: "bls",
        }),
        encryptedSecretKey: expect.objectContaining({
          data: expect.any(String),
        }),
      })
    );
    expect(store.getState().accounts.items).toHaveLength(1);
    expect(store.getState().accounts.items[0]).toEqual(
      expect.objectContaining({ label: "Existing" })
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  test("does not prepare an account when the existing master password is wrong", async () => {
    await store.dispatch(
      restoreFromSecretKey({ secretKey: mockBlsSecretKey, label: "Existing", password: PASSWORD })
    );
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

    await act(() => user.type(screen.getByTestId("password"), "WrongPassword123!"));
    await act(() => user.click(screen.getByRole("button", { name: "Submit" })));

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ status: "error" }))
    );
    expect(goToStep).not.toHaveBeenCalled();
    expect(store.getState().accounts.items).toHaveLength(1);
  });
});
