import { makeStore } from "@amami/state";
import type * as StateModule from "@amami/state";

import { MasterPassword } from "./MasterPassword";
import { act, render, screen, userEvent, waitFor } from "../../../mocks/testUtils";

const { prepareBlsAccountMock } = vi.hoisted(() => ({
  prepareBlsAccountMock: vi.fn(),
}));

vi.mock("@amami/state", async importOriginal => {
  const actual = await importOriginal<typeof StateModule>();

  return {
    ...actual,
    prepareBlsAccount: (...args: Parameters<typeof actual.prepareBlsAccount>) =>
      prepareBlsAccountMock(...args),
  };
});

const PASSWORD = "Qwerty123123!23vcxz";

describe("<MasterPassword /> cancellation", () => {
  it("does not navigate after unmounting while the tz4 key is being prepared", async () => {
    let resolvePrepare: ((value: unknown) => void) | undefined;
    const pending = new Promise(resolve => {
      resolvePrepare = resolve;
    });
    prepareBlsAccountMock.mockReturnValue(pending);

    const user = userEvent.setup();
    const goToStep = vi.fn();
    const onClose = vi.fn();
    const store = makeStore();
    const { unmount } = render(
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
    await waitFor(() => expect(prepareBlsAccountMock).toHaveBeenCalledTimes(1));

    unmount();
    await act(async () => {
      resolvePrepare?.({
        secretKey: "BLsk1WMPAhZeJzXkiXyaxiYoy72Kq4QwFN6pWPAzB7daYE8Zm22RA9",
        account: {
          type: "secret_key",
          curve: "bls",
          label: "tz4 Address",
          address: { type: "implicit", pkh: "tz4AihNkfQ47MAyv5nXTAiFsxvGqAMGFk9wX" },
          pk: "BLpk1rPfngULBtgaEaGYT3ympFNz5cRY4gQFqEjfJVLX4Y9FC3KpdbgcdGsFSGNqUEuV7JUaFLDc",
        },
        encryptedSecretKey: { iv: "00", salt: "00", data: "00" },
      });
      await pending;
    });

    expect(goToStep).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(store.getState().accounts.items).toEqual([]);
    expect(store.getState().accounts.secretKeys).toEqual({});
  });
});
