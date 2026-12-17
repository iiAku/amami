import {
  render,
  screen,
  userEvent,
} from "../../../../mocks/testUtils";

import { JsonPacketPasteField } from "./JsonPacketPasteField";

const baseProps = {
  label: "JSON",
  onChange: vi.fn(),
  placeholder: "{}",
  testId: "json-field",
  value: "",
};

describe("<JsonPacketPasteField />", () => {
  it("renders Paste below the textarea at full width without a paired action", () => {
    render(<JsonPacketPasteField {...baseProps} />);

    const textarea = screen.getByTestId("json-field");
    const paste = screen.getByTestId("json-field-paste");

    expect(textarea.compareDocumentPosition(paste) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(textarea.parentElement).not.toBe(paste.parentElement);
    expect(paste.parentElement).toHaveClass("mbs-2", "flex", "gap-2", "inline-full");
    expect(paste).toHaveClass("flex-1");
    expect(paste).toHaveAttribute("type", "button");
  });

  it("shares the row equally with a field action below the textarea", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <JsonPacketPasteField
        {...baseProps}
        action={{
          label: "Add signature share",
          onClick,
          testId: "add-share",
        }}
      />
    );

    const textarea = screen.getByTestId("json-field");
    const paste = screen.getByTestId("json-field-paste");
    const action = screen.getByTestId("add-share");

    expect(textarea.compareDocumentPosition(paste) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(textarea.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(paste.parentElement).toBe(action.parentElement);
    expect(paste.parentElement).toHaveClass("mbs-2", "flex", "gap-2", "inline-full");
    expect(paste).toHaveClass("flex-1");
    expect(action).toHaveClass("flex-1");
    expect(action).toHaveTextContent("Add signature share");

    await user.click(action);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("forwards the action disabled state", () => {
    render(
      <JsonPacketPasteField
        {...baseProps}
        action={{
          label: "Add signature share",
          onClick: vi.fn(),
          testId: "add-share",
          disabled: true,
        }}
      />
    );

    expect(screen.getByTestId("add-share")).toBeDisabled();
  });
});
