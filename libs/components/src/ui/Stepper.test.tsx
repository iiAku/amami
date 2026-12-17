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
});
