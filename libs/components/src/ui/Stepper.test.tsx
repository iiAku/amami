import { render, screen } from "@testing-library/react";

import { Stepper } from "./Stepper";

describe("Stepper", () => {
  it("marks completed, current and future steps", () => {
    render(<Stepper currentStep={1} steps={["Participants", "Review", "Share"]} />);

    const step0 = screen.getByTestId("wizard-step-0");
    const step1 = screen.getByTestId("wizard-step-1");
    const step2 = screen.getByTestId("wizard-step-2");

    expect(step0).toHaveTextContent("✓");
    expect(step1).toHaveAttribute("aria-current", "step");
    expect(step1).toHaveTextContent("2");
    expect(step2).toHaveTextContent("3");
    expect(screen.getByRole("list", { name: "Wizard progress" })).toBeInTheDocument();
  });

  it("fills the available width and ends at the last step", () => {
    render(<Stepper currentStep={0} steps={["Review", "Share", "Signatures", "Send"]} />);

    const stepper = screen.getByTestId("wizard-stepper");
    const firstStep = screen.getByTestId("wizard-step-0");
    const lastStep = screen.getByTestId("wizard-step-3");

    expect(stepper).toHaveClass("inline-full");
    expect(firstStep).toHaveClass("flex-1");
    expect(lastStep).toHaveClass("shrink-0");
    expect(lastStep).not.toHaveClass("flex-1");
  });
});
