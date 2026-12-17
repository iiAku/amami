import { SecretCopyButton } from "./SecretCopyButton";
import { act, fireEvent, render, screen } from "../../mocks/testUtils";

const clipboardWriteText = vi.fn();
const clipboardClear = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  clipboardWriteText.mockClear();
  clipboardClear.mockClear();
  Object.defineProperty(window, "electronAPI", {
    configurable: true,
    value: { clipboardClear, clipboardWriteText },
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("<SecretCopyButton />", () => {
  it("copies the secret and clears the clipboard 30 seconds after the latest copy", () => {
    render(<SecretCopyButton value="secret" />);

    const copyButton = screen.getByRole("button", { name: "Copy to clipboard" });
    fireEvent.click(copyButton);
    expect(clipboardWriteText).toHaveBeenCalledWith("secret");
    expect(clipboardWriteText).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Copied", { exact: true })).toBeVisible();
    expect(screen.queryByText("Copied!")).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    fireEvent.click(copyButton);

    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(clipboardClear).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(clipboardClear).toHaveBeenCalledTimes(1);
  });

  it("cleans up popover timers on unmount while keeping clipboard auto-clear", () => {
    const { unmount } = render(<SecretCopyButton value="secret" />);

    fireEvent.click(screen.getByRole("button", { name: "Copy to clipboard" }));
    expect(() => unmount()).not.toThrow();

    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    expect(clipboardClear).toHaveBeenCalledTimes(1);
  });
});
