import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "../app/App";

describe("App foundation", () => {
  it("renders BugRewind identity and static mode badge", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "BugRewind" })).toBeInTheDocument();
    expect(screen.getByText(/Rewind history\. Rediscover bugs\. Rethink detection\./)).toBeInTheDocument();
    expect(screen.getByTestId("mode-badge")).toHaveTextContent(/Static Mode/i);
  });

  it("labels the preview matrix as synthetic", () => {
    render(<App />);
    expect(screen.getByText(/Synthetic preview only/i)).toBeInTheDocument();
  });
});
