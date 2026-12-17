import { type SecretKeyAccount, mockSecretKeyAccount } from "@amami/core";
import { type EncryptedData } from "@amami/crypto";
import { makeStore, mockToast } from "@amami/state";
import { mockBlsSecretKey } from "@amami/tezos";

import { ShowTz4Backup } from "./ShowTz4Backup";
import { act, render, screen, userEvent, waitFor } from "../../../mocks/testUtils";

const onClose = vi.fn();

const account: SecretKeyAccount = {
  ...mockSecretKeyAccount(0, "tz4 Address"),
  curve: "bls",
  pk: "BLpk1rPfngULBtgaEaGYT3ympFNz5cRY4gQFqEjfJVLX4Y9FC3KpdbgcdGsFSGNqUEuV7JUaFLDc",
  proof: "BLsigProof",
};

const encryptedSecretKey: EncryptedData = {
  iv: "00",
  salt: "00",
  data: "00",
};

const fixture = () => (
  <ShowTz4Backup
    account={account}
    encryptedSecretKey={encryptedSecretKey}
    onClose={onClose}
    secretKey={mockBlsSecretKey}
  />
);

beforeEach(() => {
  onClose.mockClear();
  mockToast.mockClear();
  Object.defineProperty(window, "electronAPI", {
    configurable: true,
    value: {
      clipboardClear: vi.fn(),
      clipboardWriteText: vi.fn(),
    },
  });
});

describe("<ShowTz4Backup />", () => {
  it("links to the tz4 guide while the backup is pending confirmation", () => {
    render(fixture());

    const learnMore = screen.getByRole("link", {
      name: "Learn more about tz4 addresses",
    });
    expect(learnMore).toBeVisible();
    expect(learnMore).toHaveAttribute("href", "https://amami.jtez.xyz/tz4");
    expect(learnMore).toHaveAttribute("target", "_blank");
    expect(screen.getByTestId("tz4-secret-key")).toHaveTextContent("********");
  });

  it("hides the secret key until the user reveals it", async () => {
    const user = userEvent.setup();
    render(fixture());

    expect(screen.getByTestId("tz4-secret-key")).toHaveTextContent("********");
    expect(screen.queryByText(mockBlsSecretKey)).not.toBeInTheDocument();

    await act(() => user.click(screen.getByTestId("show-tz4-secret-key-button")));

    expect(screen.getByTestId("tz4-secret-key")).toHaveTextContent(mockBlsSecretKey);
  });

  it("copies the secret key to the clipboard", async () => {
    const user = userEvent.setup();
    render(fixture());

    await act(() => user.click(screen.getByRole("button", { name: "Copy to clipboard" })));

    expect(window.electronAPI.clipboardWriteText).toHaveBeenCalledWith(mockBlsSecretKey);
  });

  it("requires explicit confirmation and only then persists the account", async () => {
    const user = userEvent.setup();
    const store = makeStore();
    render(fixture(), { store });

    const confirmButton = screen.getByRole("button", { name: "OK, I've saved it" });
    expect(confirmButton).toBeDisabled();

    await act(() => user.click(screen.getByRole("checkbox")));
    expect(confirmButton).toBeEnabled();
    expect(store.getState().accounts.items).toEqual([]);
    expect(store.getState().accounts.secretKeys).toEqual({});

    await act(() => user.click(confirmButton));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(store.getState().accounts.items).toEqual([account]);
    expect(store.getState().accounts.secretKeys[account.address.pkh]).toEqual(
      encryptedSecretKey
    );
    expect(mockToast).toHaveBeenCalledWith({
      description: "tz4 address created!",
      status: "success",
    });
  });
});
