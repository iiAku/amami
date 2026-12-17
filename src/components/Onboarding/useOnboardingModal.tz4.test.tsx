import { mockMnemonicAccount } from "@amami/core";
import { type AmamiStore, addTestAccount, makeStore } from "@amami/state";

import { useOnboardingModal } from "./useOnboardingModal";
import { act, render, screen, userEvent, waitFor } from "../../mocks/testUtils";

const PASSWORD = "Qwerty123123!23vcxz";

const Harness = () => {
  const { modalElement, onOpen } = useOnboardingModal();

  return (
    <>
      <button onClick={onOpen} type="button">
        Open onboarding
      </button>
      {modalElement}
    </>
  );
};

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  addTestAccount(store, mockMnemonicAccount(0));
});

describe("useOnboardingModal tz4 generation flow", () => {
  it("generates a tz4 address end-to-end and persists it only after backup confirmation", async () => {
    const user = userEvent.setup();
    render(<Harness />, { store });

    await act(() => user.click(screen.getByRole("button", { name: "Open onboarding" })));
    await act(() => user.click(screen.getByRole("button", { name: "Generate tz4 address" })));
    expect(screen.getByRole("heading", { name: "Name Your Account" })).toBeInTheDocument();

    await act(() => user.click(screen.getByRole("button", { name: "Continue" })));
    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await act(() => user.type(screen.getByTestId("confirmation"), PASSWORD));
    await act(() => user.click(screen.getByRole("button", { name: "Submit" })));

    await waitFor(
      () => expect(screen.getByRole("heading", { name: "Record tz4 Secret Key" })).toBeInTheDocument(),
      { timeout: 3000 }
    );
    expect(store.getState().accounts.items).toHaveLength(1);

    const confirmButton = screen.getByRole("button", { name: "OK, I've saved it" });
    expect(confirmButton).toBeDisabled();
    await act(() => user.click(screen.getByRole("checkbox")));
    await act(() => user.click(confirmButton));

    await waitFor(() => expect(store.getState().accounts.items).toHaveLength(2));
    expect(store.getState().accounts.items[1]).toEqual(
      expect.objectContaining({
        type: "secret_key",
        curve: "bls",
        label: "tz4 Address",
      })
    );
    const created = store.getState().accounts.items[1];
    expect(store.getState().accounts.secretKeys[created.address.pkh]).toBeDefined();
  });
});
