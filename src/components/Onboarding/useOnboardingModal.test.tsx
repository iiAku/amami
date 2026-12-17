import { mockMnemonicAccount } from "@amami/core";
import { type AmamiStore, addTestAccount, makeStore } from "@amami/state";

import { useOnboardingModal } from "./useOnboardingModal";
import { act, render, screen, userEvent } from "../../mocks/testUtils";

const { capturedGoToStep } = vi.hoisted(() => ({
  capturedGoToStep: {
    current: undefined as ((step: unknown) => void) | undefined,
  },
}));

vi.mock("./connectOrCreate/ConnectOrCreate", () => ({
  ConnectOrCreate: ({ goToStep }: { goToStep: (step: unknown) => void }) => (
    <>
      <button
        onClick={() => goToStep({ type: "notice" })}
        type="button"
      >
        Add account
      </button>
      <button
        onClick={() => goToStep({ type: "restoreBackup" })}
        type="button"
      >
        Restore backup
      </button>
      <button
        onClick={() =>
          goToStep({
            type: "showTz4Backup",
            secretKey: "BLsk123",
            account: { type: "secret_key", curve: "bls", label: "tz4 Address" },
            encryptedSecretKey: { iv: "00", salt: "00", data: "00" },
          })
        }
        type="button"
      >
        Show tz4 backup
      </button>
    </>
  ),
}));

vi.mock("./showTz4Backup/ShowTz4Backup", () => ({
  ShowTz4Backup: ({ onClose }: { onClose: () => void }) => (
    <div>
      <span>Tz4 backup step</span>
      <button onClick={onClose} type="button">
        Confirm tz4 backup
      </button>
    </div>
  ),
}));

vi.mock("./restoreBackupFile/RestoreBackupFile", () => ({
  RestoreBackupFile: ({ onRestoreComplete }: { onRestoreComplete?: () => void }) => (
    <div>
      <span>Restore step</span>
      <button onClick={onRestoreComplete} type="button">
        Complete restore
      </button>
    </div>
  ),
}));

vi.mock("./notice/Notice", () => ({
  Notice: ({ goToStep }: { goToStep: (step: unknown) => void }) => {
    capturedGoToStep.current = goToStep;
    return <div>Notice step</div>;
  },
}));

vi.mock("./showSeedphrase/ShowSeedphrase", () => ({
  ShowSeedphrase: () => <div>Seed step</div>,
}));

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
  capturedGoToStep.current = undefined;
  addTestAccount(store, mockMnemonicAccount(0));
});

describe("useOnboardingModal", () => {
  it("ignores step changes from a previous session after closing", async () => {
    const user = userEvent.setup();
    render(<Harness />, { store });

    await act(() => user.click(screen.getByRole("button", { name: "Open onboarding" })));
    await act(() => user.click(screen.getByRole("button", { name: "Add account" })));

    expect(screen.getByText("Notice step")).toBeInTheDocument();
    expect(capturedGoToStep.current).toBeDefined();

    await act(() => user.click(screen.getByRole("button", { name: "Close" })));
    await act(() => user.click(screen.getByRole("button", { name: "Open onboarding" })));

    expect(screen.getByRole("button", { name: "Add account" })).toBeInTheDocument();

    act(() => {
      capturedGoToStep.current?.({
        type: "showSeedphrase",
        account: { type: "mnemonic", mnemonic: "test mnemonic" },
      });
    });

    expect(screen.getByRole("button", { name: "Add account" })).toBeInTheDocument();
    expect(screen.queryByText("Seed step")).not.toBeInTheDocument();
  });

  it("keeps the modal open after a backup restore completes", async () => {
    const user = userEvent.setup();
    render(<Harness />, { store });

    await act(() => user.click(screen.getByRole("button", { name: "Open onboarding" })));
    await act(() => user.click(screen.getByRole("button", { name: "Restore backup" })));

    expect(screen.getByText("Restore step")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();

    await act(() => user.click(screen.getByRole("button", { name: "Complete restore" })));

    expect(screen.getByText("Restore step")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
  });

  it("blocks closing on the tz4 backup step until the user confirms", async () => {
    const user = userEvent.setup();
    render(<Harness />, { store });

    await act(() => user.click(screen.getByRole("button", { name: "Open onboarding" })));
    await act(() => user.click(screen.getByRole("button", { name: "Show tz4 backup" })));

    expect(screen.getByText("Tz4 backup step")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();

    await act(() => user.click(screen.getByRole("button", { name: "Confirm tz4 backup" })));

    expect(screen.queryByText("Tz4 backup step")).not.toBeInTheDocument();
  });
});
