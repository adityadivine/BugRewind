import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "../app/App";

describe("BugRewind Workbench", () => {
  it("renders identity, static demo badge, and observatory", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "BugRewind" })).toBeInTheDocument();
    expect(screen.getByTestId("mode-badge")).toHaveTextContent(/Synthetic Demo/i);
    expect(screen.getByText(/Repository Observatory/i)).toBeInTheDocument();
  });

  it("navigates to Detectability Matrix and opens Evidence Inspector", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("tab", { name: "Detectability Matrix" }));
    expect(screen.getByText(/Synthetic preview only/i)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: /Authentication validation \(#42\) at v1\.1: MATCHING_REGRESSION_FAILURE/i,
      })
    );
    expect(screen.getByTestId("evidence-drawer")).toHaveTextContent(/ev-a2/);
  });

  it("shows explicit unknown discovery date in Lifecycle Timeline", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("tab", { name: "Lifecycle Timeline" }));
    expect(screen.getByText(/UNKNOWN DATE/)).toBeInTheDocument();
  });
});
