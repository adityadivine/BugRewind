import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "../app/App";
import {
  escapeHtml,
  exportDetectabilityCsv,
  exportMarkdownReport,
  exportSafeHtmlReport,
  sanitizeCsvCell,
} from "../lib/reports";
import { SYNTHETIC_DEMO } from "../lib/syntheticData";

describe("BugRewind Workbench", () => {
  it("renders identity, static demo badge, and observatory", () => {
    render(<App />);
    expect(
      screen.getByRole("heading", { name: /Investigate bugs across the history of software/i })
    ).toBeInTheDocument();
    expect(screen.getByTestId("mode-badge")).toHaveTextContent(/Synthetic Demo/i);
    expect(screen.getByText(/Software Archaeology/i)).toBeInTheDocument();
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

  it("shows Transplantation Lab approval gate disabled in static mode", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("tab", { name: "Transplantation Lab" }));
    expect(
      screen.getByRole("button", { name: /Requires Connected Engine \+ Isolation/i })
    ).toBeDisabled();
  });

  it("enforces historical cutoff and abstains in AI Assistant tab", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("tab", { name: "AI Assistant" }));
    fireEvent.change(screen.getByLabelText(/Historical Knowledge Cutoff Date/i), {
      target: { value: "2026-02-01" },
    });
    fireEvent.change(screen.getByLabelText(/Investigation Query/i), {
      target: { value: "repair commit" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Retrieve Grounded Evidence/i }));
    expect(screen.getByTestId("ai-results")).toHaveTextContent(/Abstained/i);
  });

  it("protects CSV and HTML exports against injection", () => {
    expect(sanitizeCsvCell("=SUM(A1:A2)")).toBe(`"'=SUM(A1:A2)"`);
    expect(escapeHtml("<script>alert(1)</script>")).toBe(
      "&lt;script&gt;alert(1)&lt;/script&gt;"
    );
    expect(exportDetectabilityCsv(SYNTHETIC_DEMO)).toContain("UNTESTED");
    expect(exportMarkdownReport(SYNTHETIC_DEMO)).toContain("## Detectability Matrix");
    expect(exportSafeHtmlReport(SYNTHETIC_DEMO)).not.toContain("<script>");
  });
});
