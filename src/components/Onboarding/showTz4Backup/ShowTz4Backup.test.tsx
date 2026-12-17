import { mockToast } from "@amami/state";
import { mockBlsSecretKey } from "@amami/tezos";

import { ShowTz4Backup } from "./ShowTz4Backup";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

const onClose = vi.fn();

beforeEach(() => {
  onClose.mockClear();
  Object.defineProperty(window, "electronAPI", {
    configurable: true,
    value: {
      clipboardClear: vi.fn(),
      clipboardWriteText: vi.fn(),
    },
  });
});

describe("<ShowTz4Backup />", () => {
  it("hides the secret key until the user reveals it", async () => {
    const user = userEvent.setup();
    render(<ShowTz4Backup onClose={onClose} secretKey={mockBlsSecretKey} />);

    expect(screen.getByTestId("tz4-secret-key")).toHaveTextContent("********");
    expect(screen.queryByText(mockBlsSecretKey)).not.toBeInTheDocument();

    await act(() => user.click(screen.getByTestId("show-tz4-secret-key-button")));

    expect(screen.getByTestId("tz4-secret-key")).toHaveTextContent(mockBlsSecretKey);
  });

  it("copies the secret key to the clipboard", async () => {
    const user = userEvent.setup();
    render(<ShowTz4Backup onClose={onClose} secretKey={mockBlsSecretKey} />);

    await act(() => user.click(screen.getByRole("button", { name: "Copy to clipboard" })));

    expect(window.electronAPI.clipboardWriteText).toHaveBeenCalledWith(mockBlsSecretKey);
  });

  it("confirms the backup and closes with a success toast", async () => {
    const user = userEvent.setup();
    render(<ShowTz4Backup onClose={onClose} secretKey={mockBlsSecretKey} />);

    await act(() => user.click(screen.getByRole("button", { name: "OK, I've saved it" })));

    expect(mockToast).toHaveBeenCalledWith({
      description: "Account successfully created!",
      status: "success",
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
