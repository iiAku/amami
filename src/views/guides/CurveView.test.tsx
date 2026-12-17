import { render, screen } from "@testing-library/react";

import { CurveView } from "./CurveView";

describe("CurveView", () => {
  it("explains the supported signing curves and how to restore accounts", () => {
    render(<CurveView />);

    expect(screen.getByRole("heading", { level: 1, name: "Signing curves" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What is a signing curve?" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Supported curves" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Security" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Restoring an account" })).toBeInTheDocument();
    expect(screen.getByText("Ed25519")).toBeInTheDocument();
    expect(screen.getByText("Secp256k1")).toBeInTheDocument();
    expect(screen.getByText("P-256")).toBeInTheDocument();
    expect(document.title).toBe("Signing curves — Amami");
  });
});
