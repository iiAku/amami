import { Dialog, Portal } from "@amami/components";

import { ChooseMultisigType } from "./ChooseMultisigType";
import { render, screen } from "../../../mocks/testUtils";

const fixture = () => (
  <Dialog.Root open={true}>
    <Portal>
      <ChooseMultisigType />
    </Portal>
  </Dialog.Root>
);

describe("<ChooseMultisigType />", () => {
  it("offers both multisig types and links to their comparison guide", () => {
    render(fixture());

    expect(
      screen.getByRole("heading", { name: "Create New Multisig" })
    ).toBeInTheDocument();
    expect(screen.getByTestId("contract-multisig-option")).toHaveTextContent(
      "Contract Multisig"
    );
    expect(screen.getByTestId("native-multisig-option")).toHaveTextContent(
      "Native tz4 Multisig (BLS)"
    );
    const comparison = screen.getByRole("link", {
      name: "Compare contract and native multisig",
    });
    expect(comparison).toBeVisible();
    expect(comparison).toHaveAttribute(
      "href",
      "https://amami.jtez.xyz/multisig-comparison"
    );
    expect(comparison).toHaveAttribute("target", "_blank");
  });
});
