import { Dialog, Portal } from "@amami/components";

import { render, screen } from "../../../../mocks/testUtils";
import { WizardPasswordPrompt } from "./WizardPasswordPrompt";

describe("<WizardPasswordPrompt />", () => {
  it("uses the standard md width for Amami Password", () => {
    render(
      <Dialog.Root open size="lg">
        <Portal>
          <WizardPasswordPrompt isLoading={false} onSubmit={vi.fn()} />
        </Portal>
      </Dialog.Root>
    );

    expect(screen.getByRole("heading", { name: "Amami Password" })).toBeInTheDocument();
    const content = screen.getByTestId("password").closest("[data-size]");
    expect(content).toHaveAttribute("data-size", "md");
    expect(content).toHaveClass("max-inline-160");
    expect(content).not.toHaveClass("max-inline-208");
  });
});
