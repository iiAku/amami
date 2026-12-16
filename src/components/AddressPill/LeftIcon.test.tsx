import { mockContractAddress } from "@amami/tezos";

import { LeftIcon } from "./LeftIcon";
import { render, screen } from "../../mocks/testUtils";

describe("<LeftIcon />", () => {
  it.each(["multisig", "fa1.2", "fa2", "baker", "contact"] as const)(
    "renders %s left icon",
    type => {
      render(
        <LeftIcon
          addressKind={{
            type,
            pkh: mockContractAddress(0).pkh,
            label: "label" as any,
          }}
        />
      );

      expect(screen.getByTestId(`${type}-icon`)).toBeInTheDocument();
    }
  );

  it.each([
    ["fa1.2", "FA1.2"],
    ["fa2", "FA2"],
  ] as const)("renders %s as a typographic label", (type, label) => {
    render(
      <LeftIcon
        addressKind={{
          type,
          pkh: mockContractAddress(0).pkh,
          label: null,
        }}
      />
    );

    const icon = screen.getByTestId(`${type}-icon`);
    expect(icon.tagName).toBe("SPAN");
    expect(icon).toHaveTextContent(label);
    expect(icon).toHaveClass("font-standard", "font-semibold");
  });

  it.each(["ledger", "secret_key", "unknown"])("returns null for %s", type => {
    render(
      <LeftIcon
        addressKind={{
          type: type as any,
          pkh: mockContractAddress(0).pkh,
          label: "label",
        }}
      />
    );

    expect(screen.queryByTestId(/-icon$/)).not.toBeInTheDocument();
  });
});
