import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../app/App";
import { fetchEngineCapabilities } from "../lib/engineClient";
import { buildBundleFromRealScan } from "../lib/realBundle";
import {
  escapeHtml,
  exportDetectabilityCsv,
  exportMarkdownReport,
  exportSafeHtmlReport,
  sanitizeCsvCell,
} from "../lib/reports";
import { SYNTHETIC_DEMO } from "../lib/syntheticData";

describe("BugRewind Workbench", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "#/");
  });

  it("renders Landing page in light mode by default and enters Observatory", () => {
    render(<App />);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(
      screen.getByRole("heading", { name: /Investigate bugs across the history of software/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /How to use BugRewind \(step by step\)/i })
    ).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Try interactive demo" })[0]);
    expect(screen.getByRole("heading", { name: "Observatory" })).toBeInTheDocument();
    expect(screen.getByTestId("mode-badge")).toHaveTextContent(/Static mode/i);
    expect(screen.getByText(/Historical defect landscape/i)).toBeInTheDocument();
  });

  it("navigates to Detectability matrix and opens side-panel Evidence inspector", () => {
    render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: "Open workspace" })[0]);
    fireEvent.click(screen.getByRole("tab", { name: "Detectability matrix" }));
    expect(screen.getByText(/Synthetic preview only/i)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: /Authentication validation \(#42\) at v1\.1: Defect detected/i,
      })
    );
    expect(screen.getByTestId("evidence-drawer")).toHaveTextContent(/ev-a2/);
  });

  it("shows explicit unknown discovery date in Lifecycle timeline", () => {
    render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: "Open workspace" })[0]);
    fireEvent.click(screen.getByRole("tab", { name: "Lifecycle timeline" }));
    expect(screen.getByText(/UNKNOWN DATE/)).toBeInTheDocument();
  });

  it("shows Transplantation lab approval gate disabled in static mode", () => {
    render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: "Open workspace" })[0]);
    fireEvent.click(screen.getByRole("tab", { name: "Transplantation lab" }));
    expect(
      screen.getByRole("button", { name: /Preview immutable plan digest/i })
    ).toBeDisabled();
  });

  it("enforces historical cutoff and abstains in AI assistant tab", () => {
    render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: "Open workspace" })[0]);
    fireEvent.click(screen.getByRole("tab", { name: "AI assistant" }));
    fireEvent.change(screen.getByLabelText(/Historical knowledge cutoff date/i), {
      target: { value: "2026-02-01" },
    });
    fireEvent.change(screen.getByLabelText(/Investigation query/i), {
      target: { value: "repair commit" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Retrieve grounded evidence/i }));
    expect(screen.getByTestId("ai-results")).toHaveTextContent(/Abstained/i);
  });

  it("opens Documentation from navbar Docs link and navigates to features", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Docs" }));
    expect(screen.getByRole("heading", { name: "Documentation" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /3-minute quickstart: run BugRewind locally/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /What works on GitHub Pages vs locally/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Detectability matrix" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Transplantation lab" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open Detectability matrix" }));
    expect(screen.getByRole("heading", { name: "Detectability matrix" })).toBeInTheDocument();
    expect(screen.getByTestId("evidence-drawer")).toBeInTheDocument();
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

  it("renders footer with LinkedIn, GitHub, and Gmail contact links", () => {
    render(<App />);
    const linkedin = screen.getByRole("link", { name: "LinkedIn" });
    const github = screen.getByRole("link", { name: "GitHub" });
    const email = screen.getByRole("link", { name: "Email" });
    expect(linkedin).toHaveAttribute("href", "https://www.linkedin.com/in/adityadivine/");
    expect(github).toHaveAttribute("href", "https://github.com/adityadivine");
    expect(email).toHaveAttribute("href", "mailto:aditya.swe.work@gmail.com");
  });

  it("scrolls smoothly to top when BugRewind logo is clicked", () => {
    const scrollSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "BugRewind" }));
    expect(scrollSpy).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    scrollSpy.mockRestore();
  });

  it("toggles light and dark mode with Ctrl+B", () => {
    render(<App />);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    fireEvent.keyDown(window, { key: "b", ctrlKey: true });
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    fireEvent.keyDown(window, { key: "B", ctrlKey: true });
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });

  it("opens About and Contact us from navbar and submits email form to Gmail", () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "About" }));
    expect(screen.getByRole("heading", { name: "About BugRewind" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Contact us" }));
    expect(screen.getByRole("heading", { name: "Contact us" })).toBeInTheDocument();
    expect(screen.getByText("linkedin.com/in/adityadivine")).toBeInTheDocument();
    expect(screen.getByText("github.com/adityadivine")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Subject/i), {
      target: { value: "Hello" },
    });
    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "Testing contact form" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Open in Gmail" }));
    expect(openSpy).toHaveBeenCalledWith(
      expect.stringContaining("https://mail.google.com/mail/?view=cm&to=aditya.swe.work%40gmail.com"),
      "_blank",
      "noopener,noreferrer"
    );
    openSpy.mockRestore();
  });

  it("supports in-app Back button after navigating to a detail view", () => {
    const backSpy = vi.spyOn(window.history, "back").mockImplementation(() => {});
    render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: "Try interactive demo" })[0]);
    expect(window.location.hash).toBe("#/overview");
    expect(screen.getByRole("heading", { name: "Observatory" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Detectability matrix" }));
    expect(window.location.hash).toBe("#/matrix");
    expect(screen.getByRole("heading", { name: "Detectability matrix" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Go back" }));
    expect(backSpy).toHaveBeenCalledTimes(1);
    backSpy.mockRestore();
  });

  it("updates URL hash to #/ when clicking BugRewind logo so reload stays on landing", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Docs" }));
    expect(window.location.hash).toBe("#/docs");
    expect(screen.getByRole("heading", { name: "Documentation" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "BugRewind" }));
    expect(window.location.hash).toBe("#/");
    expect(
      screen.getByRole("heading", { name: /Investigate bugs across the history of software/i })
    ).toBeInTheDocument();
  });

  it("does not push duplicate history entries when clicking the active route", () => {
    const pushSpy = vi.spyOn(window.history, "pushState");
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Docs" }));
    const countAfterFirst = pushSpy.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "Docs" }));
    expect(pushSpy.mock.calls.length).toBe(countAfterFirst);
    pushSpy.mockRestore();
  });

  it("opens deep-linked hash route directly and handles Back/Forward popstate", () => {
    window.history.replaceState({ landing: false, tab: "contact", idx: 0 }, "", "#/contact");
    render(<App />);
    expect(screen.getByRole("heading", { name: "Contact us" })).toBeInTheDocument();

    act(() => {
      window.history.replaceState({ landing: true, tab: "overview", idx: 0 }, "", "#/");
      window.dispatchEvent(
        new PopStateEvent("popstate", { state: { landing: true, tab: "overview", idx: 0 } })
      );
    });
    expect(
      screen.getByRole("heading", { name: /Investigate bugs across the history of software/i })
    ).toBeInTheDocument();

    act(() => {
      window.history.replaceState({ landing: false, tab: "docs", idx: 1 }, "", "#/docs");
      window.dispatchEvent(
        new PopStateEvent("popstate", { state: { landing: false, tab: "docs", idx: 1 } })
      );
    });
    expect(screen.getByRole("heading", { name: "Documentation" })).toBeInTheDocument();
  });

  it("returns actionable error messages from engineClient", async () => {
    await expect(
      fetchEngineCapabilities("https://evil.example.com", "abc")
    ).rejects.toThrow(/loopback/i);
    await expect(
      fetchEngineCapabilities("http://127.0.0.1:8765", "")
    ).rejects.toThrow(/bearer token/i);

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(
      fetchEngineCapabilities("http://127.0.0.1:8765", "tok")
    ).rejects.toThrow(/localhost:5173/i);
    fetchSpy.mockRestore();
  });

  it("converts a real local scan into an honest InvestigationBundle with zero fabricated results", () => {
    const real = buildBundleFromRealScan(
      {
        schema_version: "1.0.0",
        repository_id: "repo-devtrack",
        name: "DevTrack",
        source_kind: "local",
        origin_url: "https://github.com/adityadivine/DevTrack.git",
        default_branch: "main",
        head_commit: "09cf342c6b56ea4e7f17070d3225cb6d42ca5efb",
        is_shallow: false,
        acquisition_timestamp: "2026-12-29T13:00:00Z",
      },
      {
        mode: "full",
        ref: "HEAD",
        max_commits: 50,
        truncated: false,
        scan_digest: "abc123def456",
        revisions: [
          {
            sha: "70c493f600000000000000000000000000000000",
            parents: ["5a4ffb1600000000000000000000000000000000"],
            is_merge: false,
            author_name: "Aditya",
            author_email: "a@example.com",
            author_timestamp: "2026-12-29T01:43:40+05:30",
            committer_timestamp: "2026-12-29T01:43:40+05:30",
            subject: "fix: exclude successful sign-ins from attempt budget",
            body: "",
            tags: [],
          },
        ],
      },
      {
        "70c493f600000000000000000000000000000000": {
          repository_id: "repo-devtrack",
          repository_name: "DevTrack",
          commit_sha: "70c493f600000000000000000000000000000000",
          subject: "fix: exclude successful sign-ins from attempt budget",
          author: "Aditya",
          date: "2026-12-29T01:43:40+05:30",
          changed_files: ["auth.ts", "auth.test.ts"],
          production_files: ["auth.ts"],
          test_files: ["auth.test.ts"],
          introduction_candidates: [
            {
              candidate_id: "inc-1",
              candidate_commit_sha: "ada2e47d00000000000000000000000000000000",
              candidate_subject: "feat: limit authentication request rates",
              candidate_date: "2026-12-29T01:33:10+05:30",
              szz_variant: "conservative-blame-CMw",
              blamed_line_count: 3,
              blamed_files: ["auth.ts"],
              epistemic_category: "STATIC_INFERENCE",
              caveats: [],
              is_verified_root_cause: false,
            },
          ],
          discovered_tests: [
            {
              file_path: "auth.test.ts",
              symbol_name: "excludes successful sign-ins",
              framework: "vitest",
              assertion_count: 2,
              line_start: 10,
            },
          ],
        },
      }
    );

    expect(real.repository.name).toBe("DevTrack");
    expect(real.defects).toHaveLength(1);
    expect(real.defects[0].discoveryDate).toBeNull();
    expect(real.defects[0].opportunityDays).toBeNull();
    expect(real.defects[0].regressionTest).toBe("auth.test.ts::excludes successful sign-ins");
    expect(real.matrix[0].cells["70c493f6"].status).toBe("UNTESTED");
    expect(real.lifecycle.some((ev) => ev.eventType === "CANDIDATE_INTRODUCTION")).toBe(true);
    expect(real.lifecycle.some((ev) => ev.eventType === "DISCOVERY" && ev.date === null)).toBe(true);
  });

  it("connects, scans a repo, runs Analyze bug, and updates Defects and tests", async () => {
    window.history.replaceState({ landing: false, tab: "settings", idx: 0 }, "", "#/settings");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/capabilities")) {
        return new Response(
          JSON.stringify({
            version: "0.1.0",
            isolation_runtime: "docker",
            isolation_ready: true,
            ai_required: false,
            shell_endpoints_enabled: false,
            loopback_only: true,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/repositories/inspect")) {
        return new Response(
          JSON.stringify({
            schema_version: "1.0.0",
            repository_id: "repo-devtrack",
            name: "DevTrack",
            source_kind: "local",
            origin_url: "https://github.com/adityadivine/DevTrack.git",
            default_branch: "main",
            head_commit: "70c493f600000000000000000000000000000000",
            is_shallow: false,
            acquisition_timestamp: "2026-12-29T13:00:00Z",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/history/scan")) {
        return new Response(
          JSON.stringify({
            mode: "full",
            ref: "HEAD",
            max_commits: 50,
            truncated: false,
            scan_digest: "abc123def456",
            revisions: [
              {
                sha: "70c493f600000000000000000000000000000000",
                parents: ["5a4ffb1600000000000000000000000000000000"],
                is_merge: false,
                author_name: "Aditya",
                author_email: "a@example.com",
                author_timestamp: "2026-12-29T01:43:40+05:30",
                committer_timestamp: "2026-12-29T01:43:40+05:30",
                subject: "fix: exclude successful sign-ins from attempt budget",
                body: "",
                tags: [],
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/commits/analyze")) {
        return new Response(
          JSON.stringify({
            repository_id: "repo-devtrack",
            repository_name: "DevTrack",
            commit_sha: "70c493f600000000000000000000000000000000",
            subject: "fix: exclude successful sign-ins from attempt budget",
            author: "Aditya",
            date: "2026-12-29T01:43:40+05:30",
            changed_files: ["auth.ts", "auth.test.ts"],
            production_files: ["auth.ts"],
            test_files: ["auth.test.ts"],
            introduction_candidates: [
              {
                candidate_id: "inc-1",
                candidate_commit_sha: "ada2e47d00000000000000000000000000000000",
                candidate_subject: "feat: limit authentication request rates",
                candidate_date: "2026-12-29T01:33:10+05:30",
                szz_variant: "conservative-blame-CMw",
                blamed_line_count: 3,
                blamed_files: ["auth.ts"],
                epistemic_category: "STATIC_INFERENCE",
                caveats: [],
                is_verified_root_cause: false,
              },
            ],
            discovered_tests: [
              {
                file_path: "auth.test.ts",
                symbol_name: "excludes successful sign-ins",
                framework: "vitest",
                assertion_count: 2,
                line_start: 10,
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response("Not found", { status: 404 });
    });

    render(<App />);
    fireEvent.change(screen.getByLabelText("Ephemeral bearer token"), {
      target: { value: "tok-123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Connect local engine" }));

    expect(await screen.findByText(/Scan a local Git repository/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Local repository path"), {
      target: { value: "../DevTrack" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Scan local repository" }));

    const analyzeBtn = await screen.findByRole("button", { name: "Analyze bug" });
    fireEvent.click(analyzeBtn);

    expect(await screen.findByRole("heading", { name: /Bug analysis:/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Re-analyze" })).toBeInTheDocument();
    expect(screen.getByText(/1 SZZ · 1 test/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "View updated Defects and tests" }));
    expect(screen.getByRole("heading", { name: "Defects and tests" })).toBeInTheDocument();
    expect(screen.getAllByText("vitest").length).toBeGreaterThan(0);
    expect(screen.getByText("auth.test.ts::excludes successful sign-ins")).toBeInTheDocument();

    fetchSpy.mockRestore();
  });

  it("generates an immutable plan digest in Transplantation lab after human approval", async () => {
    window.history.replaceState({ landing: false, tab: "transplant", idx: 0 }, "", "#/transplant");
    render(<App />);
    expect(screen.getByRole("heading", { name: "Transplantation lab" })).toBeInTheDocument();

    const planBtn = screen.getByRole("button", { name: "Preview immutable plan digest" });
    expect(planBtn).toBeDisabled();

    fireEvent.click(screen.getByRole("checkbox"));
    expect(planBtn).toBeEnabled();

    fireEvent.click(planBtn);
    expect(await screen.findByText("STATIC_PREVIEW_PLAN")).toBeInTheDocument();
    expect(screen.getByText(/Security blueprint/i)).toBeInTheDocument();
    expect(screen.getByText(/--network=none/i)).toBeInTheDocument();
  });

  it("shows plain-English IMPORT_FAILURE fix card and pre-fills image tag", async () => {
    window.history.replaceState({ landing: false, tab: "settings", idx: 0 }, "", "#/settings");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/capabilities")) {
        return new Response(
          JSON.stringify({
            engine_version: "0.1.0",
            isolation_runtime: "docker",
            isolation_ready: true,
            shell_endpoints: false,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/health")) {
        return new Response(JSON.stringify({ status: "ok" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.endsWith("/jobs")) {
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.endsWith("/repositories/inspect")) {
        return new Response(
          JSON.stringify({
            repository_id: "repo-devtrack",
            name: "DevTrack",
            default_branch: "main",
            head_commit: "09cf342c00000000000000000000000000000000",
            is_shallow: false,
            resolved_path: "C:\\repos\\DevTrack",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/history/scan")) {
        return new Response(
          JSON.stringify({
            mode: "full",
            ref: "HEAD",
            max_commits: 50,
            truncated: false,
            scan_digest: "abc123def456",
            revisions: [
              {
                sha: "70c493f600000000000000000000000000000000",
                parents: [],
                is_merge: false,
                author_name: "Aditya",
                author_email: "a@example.com",
                author_timestamp: "2026-12-29T01:43:40+05:30",
                committer_timestamp: "2026-12-29T01:43:40+05:30",
                subject: "fix: exclude successful sign-ins from attempt budget",
                body: "",
                tags: [],
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/commits/analyze")) {
        return new Response(
          JSON.stringify({
            repository_id: "repo-devtrack",
            repository_name: "DevTrack",
            commit_sha: "70c493f600000000000000000000000000000000",
            subject: "fix: exclude successful sign-ins from attempt budget",
            author: "Aditya",
            date: "2026-12-29T01:43:40+05:30",
            changed_files: ["backend/test/auth.test.js"],
            production_files: [],
            test_files: ["backend/test/auth.test.js"],
            introduction_candidates: [],
            discovered_tests: [
              {
                file_path: "backend/test/auth.test.js",
                symbol_name: "returns 429",
                framework: "node-test",
                assertion_count: 1,
                line_start: 1,
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/experiments/sweep/stream") || url.endsWith("/experiments/sweep")) {
        return new Response(
          JSON.stringify({
            status: "SWEEP_COMPLETED",
            repository_id: "repo-devtrack",
            defect_id: "70c493f6",
            test_file_path: "backend/test/auth.test.js",
            source_revision: "70c493f6",
            fix_date: "2026-12-29T01:43:40+05:30",
            earliest_failing_revision: null,
            earliest_failing_date: null,
            observed_span_days: null,
            tested_count: 1,
            epistemic_category: "EXPERIMENTAL_FINDING",
            caveat: "Caveat text.",
            results: [
              {
                status: "EXECUTED",
                plan_id: "p1",
                plan_digest: "d1",
                runtime: "docker",
                container_image: "node:20-alpine",
                command: ["node", "--test"],
                source_revision: "70c493f6",
                target_revision: "70c493f6",
                revision_date: "2026-12-29T01:43:40+05:30",
                test_file_path: "backend/test/auth.test.js",
                exit_code: 1,
                outcome: "IMPORT_FAILURE",
                raw_output_digest: "0123456789abcdef",
                output_excerpt: "Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'express'",
                epistemic_category: "EXPERIMENTAL_FINDING",
                notes: [],
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response("Not found", { status: 404 });
    });

    render(<App />);
    fireEvent.change(screen.getByLabelText("Ephemeral bearer token"), {
      target: { value: "tok-123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Connect local engine" }));
    expect(await screen.findByText(/Scan a local Git repository/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Local repository path"), {
      target: { value: "../DevTrack" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Scan local repository" }));
    const analyzeBtn = await screen.findByRole("button", { name: "Analyze bug" });
    fireEvent.click(analyzeBtn);
    expect(await screen.findByRole("heading", { name: /Bug analysis:/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Open DevTrack in Observatory" }));
    fireEvent.click(screen.getByRole("button", { name: /Transplantation lab/i }));
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /Sweep all 1 revisions in Docker/i }));

    expect(await screen.findByTestId("import-failure-guide")).toBeInTheDocument();
    expect(screen.getByText(/Cannot find package 'express'/i)).toBeInTheDocument();
    expect(screen.getByText(/cd "C:\\repos\\DevTrack"/i)).toBeInTheDocument();
    expect(screen.getByText(/WORKDIR \//i)).toBeInTheDocument();
    expect(screen.getByText(/COPY backend\/package\*\.json \.\//i)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Use devtrack-test:local in Container image" })
    );
    expect(screen.getByDisplayValue("devtrack-test:local")).toBeInTheDocument();

    fetchSpy.mockRestore();
  });

  it("explains why matrix cells are Untested with direct navigation buttons", () => {
    window.localStorage.clear();
    window.history.replaceState({ landing: false, tab: "matrix", idx: 0 }, "", "#/matrix");
    render(<App />);
    const guide = screen.getByTestId("untested-cells-guide");
    expect(guide).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Why is 1 cell marked Untested\?/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open Transplantation lab" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open Engine and settings" })).toBeInTheDocument();
  });

  it("samples revisions evenly across the full scanned history (oldest to newest)", () => {
    const revisions = Array.from({ length: 21 }, (_, idx) => {
      const n = 20 - idx; // newest first, matching git log order
      const hex = n.toString(16).padStart(8, "0");
      return {
        sha: `${hex}00000000000000000000000000000000`,
        parents: [],
        is_merge: false,
        author_name: "Dev",
        author_email: "dev@example.com",
        author_timestamp: "2026-12-29T00:00:00Z",
        committer_timestamp: "2026-12-29T00:00:00Z",
        subject: n === 15 ? "fix: sample bug" : `chore: commit ${n}`,
        body: "",
        tags: [],
      };
    });
    const real = buildBundleFromRealScan(
      {
        schema_version: "1.0.0",
        repository_id: "repo-span",
        name: "SpanRepo",
        source_kind: "local",
        origin_url: null,
        default_branch: "main",
        head_commit: revisions[0].sha,
        is_shallow: false,
        acquisition_timestamp: "2026-12-29T00:00:00Z",
      },
      {
        mode: "full",
        ref: "HEAD",
        max_commits: 50,
        truncated: false,
        scan_digest: "deadbeef",
        revisions,
      }
    );
    expect(real.repository.sampledRevisions).toEqual([
      "00000000",
      "00000005",
      "0000000a",
      "0000000f",
      "00000014",
    ]);
  });

  it("supports custom commit SHA override and labels evenly spaced revisions", () => {
    window.localStorage.clear();
    window.history.replaceState({ landing: false, tab: "transplant", idx: 0 }, "", "#/transplant");
    render(<App />);
    const select = screen.getByLabelText("Select target revision");
    expect(select.innerHTML).toContain("evenly spaced matrix revisions");

    const customInput = screen.getByLabelText(/Custom commit SHA or tag/i);
    fireEvent.change(customInput, { target: { value: "deadbee" } });
    expect(screen.getByText("deadbee")).toBeInTheDocument();
  });

  it("explains why UNKNOWN appears in Detection debt when all tested commits passed", () => {
    const passedBundle = buildBundleFromRealScan(
      {
        schema_version: "1.0.0",
        repository_id: "repo-pass",
        name: "PassRepo",
        source_kind: "local",
        origin_url: null,
        default_branch: "main",
        head_commit: "00000001000000000000000000000000",
        is_shallow: false,
        acquisition_timestamp: "2026-12-29T00:00:00Z",
      },
      {
        mode: "full",
        ref: "HEAD",
        max_commits: 50,
        truncated: false,
        scan_digest: "abc",
        revisions: [
          {
            sha: "00000001000000000000000000000000",
            parents: [],
            is_merge: false,
            author_name: "Dev",
            author_email: "dev@example.com",
            author_timestamp: "2026-12-29T00:00:00Z",
            committer_timestamp: "2026-12-29T00:00:00Z",
            subject: "fix: sample bug",
            body: "",
            tags: [],
          },
        ],
      }
    );
    passedBundle.matrix[0].cells["00000001"] = {
      status: "PASS",
      note: "Passed in Docker",
    };
    window.localStorage.setItem("bugrewind.activeBundle.v1", JSON.stringify(passedBundle));
    window.history.replaceState({ landing: false, tab: "debt", idx: 0 }, "", "#/debt");
    render(<App />);
    const guide = screen.getByTestId("debt-unknown-guide");
    expect(guide).toHaveTextContent(/Every version we tested passed/i);
    expect(guide).toHaveTextContent(/older commit code/i);
    expect(screen.getByRole("button", { name: "Open Transplantation lab" })).toBeInTheDocument();
  });

  it("renders plain-English guides on Lifecycle timeline and Reports and library", () => {
    window.localStorage.clear();
    window.history.replaceState({ landing: false, tab: "lifecycle", idx: 0 }, "", "#/lifecycle");
    const { unmount } = render(<App />);
    expect(screen.getByTestId("lifecycle-guide")).toHaveTextContent(/How to read this timeline/i);
    unmount();

    window.history.replaceState({ landing: false, tab: "library", idx: 0 }, "", "#/library");
    render(<App />);
    expect(screen.getByTestId("library-guide")).toHaveTextContent(/Which file should I export\?/i);
  });

  it("supports custom comma-separated sweep revisions label in Transplantation lab", () => {
    window.localStorage.clear();
    window.history.replaceState({ landing: false, tab: "transplant", idx: 0 }, "", "#/transplant");
    render(<App />);
    const sweepInput = screen.getByLabelText(/Custom sweep revisions/i);
    fireEvent.change(sweepInput, { target: { value: "aaa1111, bbb2222, ccc3333" } });
    expect(sweepInput).toHaveValue("aaa1111, bbb2222, ccc3333");
  });
});
