import { mockMnemonicAccount } from "@amami/core";
import {
  BACKUP_PASSWORD_REQUIRED_ERROR,
  type Backup,
  addTestAccount,
  makeStore,
  mockToast,
  parseBackupFile,
  restoreBackupFile,
} from "@amami/state";
import { CustomError } from "@amami/utils";

import { RestoreBackupFile } from "./RestoreBackupFile";
import { act, fireEvent, render, screen, userEvent, waitFor } from "../../../mocks/testUtils";
import { persistor } from "../../../utils/persistor";
import { reloadApp } from "../../../utils/reloadApp";

vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  parseBackupFile: vi.fn(),
  restoreBackupFile: vi.fn(),
}));

vi.mock("../../../utils/persistor", () => ({
  persistor: {
    pause: vi.fn(),
    flush: vi.fn(),
    persist: vi.fn(),
  },
}));

vi.mock("../../../utils/reloadApp", () => ({
  reloadApp: vi.fn(),
}));

const preparedBackup: Backup = {
  "persist:accounts": JSON.stringify({ items: "[]" }),
  "persist:root": "{}",
};

const submitBackup = async () => {
  const content = JSON.stringify({});
  const file = new File([content], "backup.json", { type: "application/json" });
  Object.defineProperty(file, "text", { value: () => Promise.resolve(content) });

  const user = userEvent.setup();
  await act(async () => {
    await user.upload(screen.getByTestId("file-input"), file);
  });

  const form = screen.getByTestId("file-input").closest("form");
  if (!form) {
    throw new Error("Form not found");
  }

  await act(async () => {
    fireEvent.submit(form);
  });
};

describe("<RestoreBackupFile />", () => {
  it("requires a backup file", async () => {
    render(<RestoreBackupFile />);

    fireEvent.blur(screen.getByLabelText("Upload File"));

    await waitFor(() =>
      expect(screen.getByTestId("file-errors")).toHaveTextContent("File is required")
    );
  });

  it("does not ask for a password", () => {
    render(<RestoreBackupFile />);

    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
  });

  it("applies the backup, shows success and reloads the app", async () => {
    vi.mocked(parseBackupFile).mockResolvedValue(preparedBackup);

    render(<RestoreBackupFile />);
    await submitBackup();

    await waitFor(() => expect(restoreBackupFile).toHaveBeenCalledWith(preparedBackup));
    expect(await screen.findByText("Wallet restored")).toBeInTheDocument();

    const pauseOrder = vi.mocked(persistor.pause).mock.invocationCallOrder[0];
    const flushOrder = vi.mocked(persistor.flush).mock.invocationCallOrder[0];
    expect(pauseOrder).toBeLessThan(flushOrder);

    fireEvent.click(screen.getByRole("button", { name: "Open wallet" }));

    expect(reloadApp).toHaveBeenCalledTimes(1);
  });

  it("resumes persistence and shows an error when the backup cannot be applied", async () => {
    vi.mocked(parseBackupFile).mockResolvedValue(preparedBackup);
    vi.mocked(restoreBackupFile).mockImplementation(() => {
      throw new Error("restore failed");
    });

    render(<RestoreBackupFile />);
    await submitBackup();

    await waitFor(() => expect(persistor.persist).toHaveBeenCalled());
    expect(screen.queryByText("Wallet restored")).not.toBeInTheDocument();
    expect(mockToast).toHaveBeenCalled();
    expect(reloadApp).not.toHaveBeenCalled();
  });

  it("does not pause persistence when the backup is invalid", async () => {
    vi.mocked(parseBackupFile).mockRejectedValue(
      new CustomError("This backup was created by an older version and is no longer supported.")
    );

    render(<RestoreBackupFile />);
    await submitBackup();

    await waitFor(() => expect(mockToast).toHaveBeenCalled());
    expect(persistor.pause).not.toHaveBeenCalled();
    expect(reloadApp).not.toHaveBeenCalled();
  });

  it("asks for the backup password when the file is encrypted", async () => {
    vi.mocked(parseBackupFile)
      .mockRejectedValueOnce(new CustomError(BACKUP_PASSWORD_REQUIRED_ERROR))
      .mockResolvedValueOnce(preparedBackup);

    render(<RestoreBackupFile />);
    await submitBackup();

    const passwordInput = await screen.findByTestId("backup-password-input");
    const user = userEvent.setup();
    await act(async () => {
      await user.type(passwordInput, "secret");
    });

    const form = passwordInput.closest("form");
    if (!form) {
      throw new Error("Form not found");
    }
    await act(async () => {
      fireEvent.submit(form);
    });

    await waitFor(() => expect(restoreBackupFile).toHaveBeenCalledWith(preparedBackup));
    expect(parseBackupFile).toHaveBeenLastCalledWith(expect.any(String), "secret");
  });

  it("asks for confirmation before replacing an existing wallet", async () => {
    const store = makeStore();
    addTestAccount(store, mockMnemonicAccount(0));
    vi.mocked(parseBackupFile).mockResolvedValue(preparedBackup);

    render(<RestoreBackupFile />, { store });
    await submitBackup();

    expect(await screen.findByText("Replace current wallet?")).toBeInTheDocument();
    expect(restoreBackupFile).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(await screen.findByRole("button", { name: "Import Wallet" })).toBeInTheDocument();
    expect(restoreBackupFile).not.toHaveBeenCalled();

    await submitBackup();
    expect(await screen.findByText("Replace current wallet?")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Replace wallet" }));

    await waitFor(() => expect(restoreBackupFile).toHaveBeenCalledWith(preparedBackup));
  });
});
