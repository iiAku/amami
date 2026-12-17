import {
  fireEvent,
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
  it("renders the textarea without a Paste button and forwards changes", () => {
    const onChange = vi.fn();
    render(<JsonPacketPasteField {...baseProps} onChange={onChange} />);

    const textarea = screen.getByTestId("json-field");
    expect(screen.queryByTestId("json-field-paste")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();

    fireEvent.change(textarea, { target: { value: '{"type":"native-multisig-invite"}' } });
    expect(onChange).toHaveBeenCalledWith('{"type":"native-multisig-invite"}');
  });

  it("renders the field action full width below the textarea", async () => {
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
    const action = screen.getByTestId("add-share");

    expect(textarea.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(action).toHaveClass("mbs-2", "inline-full");
    expect(action).toHaveTextContent("Add signature share");
    expect(screen.queryByTestId("json-field-paste")).not.toBeInTheDocument();

    await user.click(action);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("forwards the action disabled state and displays field errors", () => {
    render(
      <JsonPacketPasteField
        {...baseProps}
        action={{
          label: "Add signature share",
          onClick: vi.fn(),
          testId: "add-share",
          disabled: true,
        }}
        error="Invalid signature share"
      />
    );

    expect(screen.getByTestId("add-share")).toBeDisabled();
    expect(screen.getByTestId("json-field-error")).toHaveTextContent("Invalid signature share");
  });
});
