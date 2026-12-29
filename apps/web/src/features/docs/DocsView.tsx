import type { MouseEvent } from "react";
import { CopyCommand } from "../../components/CopyCommand";
import { StatusIndicator } from "../../components/StatusIndicator";
import type { CellStatus } from "../../lib/syntheticData";

export type DocsTargetTab =
  | "overview"
  | "defects"
  | "matrix"
  | "lifecycle"
  | "debt"
  | "transplant"
  | "crossrepo"
  | "library"
  | "ai"
  | "settings"
  | "product";

interface DocsViewProps {
  onNavigate: (tab: DocsTargetTab) => void;
}

interface WorkspaceGuide {
  id: string;
  tab: DocsTargetTab;
  title: string;
  whatItIs: string;
  steps: string[];
  caveat: string;
}

const WORKSPACE_GUIDES: WorkspaceGuide[] = [
  {
    id: "observatory",
    tab: "overview",
    title: "Observatory",
    whatItIs: "Home screen for the active investigation with a guided 4-step walkthrough.",
    steps: [
      "Check the summary bar to see whether you are looking at the sample demo or an imported bundle.",
      "Follow the 4-step Start here bar if this is your first time.",
      "Click any cell in the landscape table to inspect its raw evidence note.",
    ],
    caveat: "Seeing a bug fail in an old version does not prove developers could have predicted that test at the time.",
  },
  {
    id: "matrix",
    tab: "matrix",
    title: "Detectability matrix",
    whatItIs: "Grid comparing each regression test (rows) against older saved versions (columns).",
    steps: [
      "Filter by keyword or outcome (for example API incompatible).",
      "Click any cell to open its Evidence inspector on the right.",
      "Click Export CSV in the toolbar to download a spreadsheet-safe matrix.",
    ],
    caveat: "Untested cells are never guessed or interpolated between neighboring revisions.",
  },
  {
    id: "defects",
    tab: "defects",
    title: "Defects and tests",
    whatItIs: "List of defects linked to their regression tests, fix classification, and dates.",
    steps: [
      "Click any row to view its full details in the side panel.",
      "Click Open in transplantation lab to load that test into the experiment planner.",
    ],
    caveat: "Missing discovery dates stay UNKNOWN instead of being fabricated.",
  },
  {
    id: "lifecycle",
    tab: "lifecycle",
    title: "Lifecycle timeline",
    whatItIs: "Chronological table separating introduction, earliest observed failure, reporting, and repair.",
    steps: [
      "Compare the recorded dates and epistemic tags for each event.",
      "Click a row to view its summary in Event details.",
    ],
    caveat: "An SZZ blame commit is a static inference, not a verified root cause.",
  },
  {
    id: "debt",
    tab: "debt",
    title: "Detection debt",
    whatItIs: "Elapsed days between the earliest sampled failing version and the documented report/repair.",
    steps: [
      "Compare Observed opportunity (days) alongside Report date and Repair date.",
    ],
    caveat: "Measures retrospective opportunity only, not developer blame.",
  },
  {
    id: "transplant",
    tab: "transplant",
    title: "Transplantation lab",
    whatItIs: "Preview and human approval gate before running an untrusted test in an isolated container.",
    steps: [
      "Pick a regression test, target revision, and adaptation mode (EXACT keeps assertions untouched).",
      "Confirm the human review checkbox.",
      "In Static mode (GitHub Pages), the Run button stays disabled by design. Use the local engine with Docker/Podman to run isolated tests.",
    ],
    caveat: "AI can never approve or run experiments.",
  },
  {
    id: "library",
    tab: "library",
    title: "Reports and library",
    whatItIs: "Export the active investigation or import an InvestigationBundle JSON (schema_version 1.0.0).",
    steps: [
      "Click Export JSON, CSV, Markdown, or Safe HTML (formula-injection and XSS guarded).",
      "Click Import JSON to load a compatible bundle file.",
      "Click Reset demo to return to the sample project.",
    ],
    caveat: "bugrewind history scan emits a Git history scan JSON, not a full InvestigationBundle JSON.",
  },
  {
    id: "ai",
    tab: "ai",
    title: "AI assistant",
    whatItIs: "Cutoff-filtered evidence search that refuses to leak facts dated after your chosen cutoff date.",
    steps: [
      "Set Historical knowledge cutoff date (try 2026-02-01).",
      "Search for repair commit and verify it abstains instead of leaking June 2026 evidence.",
      "Change the cutoff to 2026-12-31 and search again to see grounded citations.",
    ],
    caveat: "Runs deterministically offline in Static mode. No cloud APIs or auto-downloaded weights.",
  },
  {
    id: "crossrepo",
    tab: "crossrepo",
    title: "Cross-repository",
    whatItIs: "Illustrative multi-repository summary showing explicit denominators for compatibility ratios.",
    steps: [
      "Compare executable/sampled counts and the Pooled total row.",
    ],
    caveat: "Static mode shows synthetic illustrative figures.",
  },
  {
    id: "settings",
    tab: "settings",
    title: "Engine and settings",
    whatItIs: "Connect a local loopback Python engine (127.0.0.1) and switch Light/Dark themes (Ctrl+B).",
    steps: [
      "Run the local dev server commands shown below so the browser origin matches http://localhost:5173.",
      "Paste the printed ephemeral bearer token and click Connect local engine.",
    ],
    caveat: "For security, bugrewind serve only allows loopback origins (http://127.0.0.1:5173, http://localhost:5173, :4173) by default, not GitHub Pages origins.",
  },
];

const OUTCOMES: Array<{ status: CellStatus; meaning: string }> = [
  { status: "PASS", meaning: "Test ran in this revision and passed." },
  {
    status: "MATCHING_REGRESSION_FAILURE",
    meaning: "Test failed with the exact bug signature (retrospectively detectable).",
  },
  {
    status: "OTHER_ASSERTION_FAILURE",
    meaning: "Test failed for a different reason; not counted as finding this bug.",
  },
  {
    status: "INCOMPATIBLE",
    meaning: "Old revision lacked a required function, signature, or fixture.",
  },
  {
    status: "INFRASTRUCTURE_FAILURE",
    meaning: "Timeout or container error, not a product defect.",
  },
  { status: "FLAKY", meaning: "Repeated runs produced inconsistent results." },
  { status: "SKIPPED", meaning: "Skipped by the test runner or config." },
  { status: "UNTESTED", meaning: "Not executed. Never interpolated or guessed." },
  { status: "UNKNOWN", meaning: "Could not be classified from available evidence." },
];

export function DocsView({ onNavigate }: DocsViewProps) {
  const scrollToSection = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Documentation</h1>
          <p className="page-subtitle">
            Exact, honest instructions for using BugRewind in your browser or on your own Git
            repository.
          </p>
        </div>
        <span className="page-context">Step-by-step guide</span>
      </div>

      <div className="command-bar" role="toolbar" aria-label="Documentation actions">
        <div className="command-bar-left">
          <button type="button" className="btn btn-primary" onClick={() => onNavigate("overview")}>
            Open demo workspace
          </button>
          <button type="button" className="btn" onClick={() => onNavigate("matrix")}>
            Try detectability matrix
          </button>
          <button type="button" className="btn btn-subtle" onClick={() => onNavigate("settings")}>
            Engine setup
          </button>
        </div>
        <div className="command-bar-right">
          <a
            href="https://github.com/adityadivine/BugRewind"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-subtle"
            style={{ textDecoration: "none" }}
          >
            GitHub repo
          </a>
        </div>
      </div>

      <div className="docs-layout">
        <nav className="docs-toc" aria-label="Documentation sections">
          <div className="nav-group-label">Start here</div>
          <a className="docs-toc-link" href="#doc-quickstart" onClick={(e) => scrollToSection(e, "doc-quickstart")}>
            3-minute quickstart
          </a>
          <a className="docs-toc-link" href="#doc-modes" onClick={(e) => scrollToSection(e, "doc-modes")}>
            Static vs local engine
          </a>
          <div className="nav-group-label" style={{ marginTop: "10px" }}>
            Workspaces
          </div>
          {WORKSPACE_GUIDES.map((g) => (
            <a
              key={g.id}
              className="docs-toc-link"
              href={`#doc-${g.id}`}
              onClick={(e) => scrollToSection(e, `doc-${g.id}`)}
            >
              {g.title}
            </a>
          ))}
          <div className="nav-group-label" style={{ marginTop: "10px" }}>
            Reference
          </div>
          <a className="docs-toc-link" href="#doc-outcomes" onClick={(e) => scrollToSection(e, "doc-outcomes")}>
            Outcome statuses
          </a>
        </nav>

        <div className="docs-content">
          <section id="doc-quickstart" className="docs-section">
            <h2 className="section-title">3-minute quickstart: run BugRewind locally</h2>
            <p className="prose" style={{ marginTop: "6px" }}>
              Use these exact commands on your machine to inspect a real Git repository and connect
              the local web UI to the loopback Python engine. Requires Python 3.12+, Git, Node.js
              20+, and <code>uv</code> (Docker/Podman optional for isolated execution).
            </p>
            <div className="quickstart-commands" style={{ marginTop: "14px" }}>
              <CopyCommand
                label="Step 1 · Clone and enter repo"
                command={"git clone https://github.com/adityadivine/BugRewind.git\ncd BugRewind"}
              />
              <CopyCommand
                label="Step 2 · Install Python engine dependencies"
                command="uv --directory engine sync --extra api"
              />
              <CopyCommand
                label="Step 3 · Verify Python, Git, and Docker/Podman"
                command="uv --directory engine run bugrewind doctor"
              />
              <CopyCommand
                label="Step 4 · Inspect a Git repository (read-only)"
                command='uv --directory engine run bugrewind repo inspect ".."'
                hint='Tests on BugRewind itself. For another repo, pass its full quoted path (e.g. "C:\path\to\repo"). Target must contain a hidden .git folder (.github alone is not enough).'
              />
              <CopyCommand
                label="Step 5 · Scan bounded Git history (read-only)"
                command='uv --directory engine run bugrewind history scan ".." --max-commits 20'
                hint='Because --directory engine runs from inside engine/, use full quoted paths for other repos (or ..\repo if cloned inside BugRewind/).'
              />
              <CopyCommand
                label="Step 6 · Start the loopback API server"
                command="uv --directory engine run bugrewind serve --host 127.0.0.1"
                hint="Copy the printed ephemeral bearer token."
              />
              <CopyCommand
                label="Step 7 · Run the web UI locally (second terminal)"
                command={"npm ci\nnpm --workspace apps/web run dev"}
                hint="Leave Terminal 1 running and open a second terminal in the BugRewind folder."
              />
              <div className="info-box" style={{ marginTop: "6px" }}>
                <div className="cli-label" style={{ marginBottom: "6px" }}>
                  Step 8 · Connect the UI to your local engine
                </div>
                <ol className="docs-steps">
                  <li>
                    Open <code>http://localhost:5173/</code> (it goes straight to{" "}
                    <strong>Engine and settings</strong>).
                  </li>
                  <li>
                    Copy the highlighted <strong>Session Token</strong> from the terminal box,
                    paste it into <strong>Ephemeral bearer token</strong>, and click{" "}
                    <strong>Connect local engine</strong>.
                  </li>
                  <li>
                    The top bar switches to <code>Connected · Engine v0.1.0</code> and unlocks the{" "}
                    <strong>Scan a local Git repository</strong> panel right below.
                  </li>
                </ol>
              </div>
              <div className="info-box" style={{ marginTop: "6px" }}>
                <div className="cli-label" style={{ marginBottom: "6px" }}>
                  Step 9 · Scan your repo and explore (all pages update automatically)
                </div>
                <ol className="docs-steps">
                  <li>
                    Enter your local Git repo path (for example <code>..\DevTrack</code> or a full
                    path like <code>C:\path\to\repo</code>) and click{" "}
                    <strong>Scan local repository</strong>.
                  </li>
                  <li>
                    <strong>Every page updates automatically</strong> with your real repo:
                    Observatory, Detectability matrix, Defects and tests, Lifecycle timeline,
                    Detection debt, Transplantation lab, AI assistant, Reports and library, and the
                    top bar.
                  </li>
                  <li>
                    Click <strong>Analyze bug</strong> on any <code>FIX</code> commit to run real
                    SZZ blame (shows earlier commits likely introducing the bug) and real test
                    discovery (Python/JS/TS tests in that commit). Those findings also update{" "}
                    <strong>Defects and tests</strong> and <strong>Lifecycle timeline</strong>{" "}
                    automatically.
                  </li>
                  <li>
                    Click <strong>Open &lt;repo&gt; in Observatory</strong> to jump straight in.
                    Press <code>Ctrl+C</code> in both terminals when finished to stop the engine and
                    invalidate the token.
                  </li>
                </ol>
              </div>
            </div>
          </section>

          <section id="doc-modes" className="docs-section">
            <h2 className="section-title">What works on GitHub Pages vs locally</h2>
            <div className="data-grid-wrap" style={{ marginTop: "12px" }}>
              <table className="data-grid">
                <thead>
                  <tr>
                    <th>Capability</th>
                    <th>GitHub Pages (Static)</th>
                    <th>Local engine (Connected)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Interactive demo, matrix, timeline, evidence inspector</td>
                    <td>Yes (no install)</td>
                    <td>Yes</td>
                  </tr>
                  <tr>
                    <td>Export JSON / CSV / Markdown / Safe HTML</td>
                    <td>Yes (in browser)</td>
                    <td>Yes</td>
                  </tr>
                  <tr>
                    <td>Import InvestigationBundle JSON (schema 1.0.0)</td>
                    <td>Yes (in browser)</td>
                    <td>Yes</td>
                  </tr>
                  <tr>
                    <td>Cutoff-filtered evidence search (offline preview)</td>
                    <td>Yes (deterministic)</td>
                    <td>Yes (+ optional local Ollama)</td>
                  </tr>
                  <tr>
                    <td>Read-only Git repo inspection &amp; history scan</td>
                    <td>No (browser sandbox)</td>
                    <td>Yes (via CLI or <code>/repositories/inspect</code>)</td>
                  </tr>
                  <tr>
                    <td>Isolated Docker/Podman test execution</td>
                    <td>No</td>
                    <td>Yes (requires Docker/Podman + human approval)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {WORKSPACE_GUIDES.map((g) => (
            <section key={g.id} id={`doc-${g.id}`} className="docs-section">
              <div className="section-header">
                <h2 className="section-title">{g.title}</h2>
                <button type="button" className="btn" onClick={() => onNavigate(g.tab)}>
                  Open {g.title}
                </button>
              </div>
              <p className="prose">{g.whatItIs}</p>
              <ol className="docs-steps" style={{ marginTop: "10px" }}>
                {g.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <p className="note-line">
                <strong>Note:</strong> {g.caveat}
              </p>
            </section>
          ))}

          <section id="doc-outcomes" className="docs-section">
            <h2 className="section-title">Outcome statuses</h2>
            <div className="data-grid-wrap" style={{ marginTop: "12px" }}>
              <table className="data-grid">
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Contract code</th>
                    <th>Plain-English meaning</th>
                  </tr>
                </thead>
                <tbody>
                  {OUTCOMES.map((o) => (
                    <tr key={o.status}>
                      <td>
                        <StatusIndicator status={o.status} />
                      </td>
                      <td>
                        <code>{o.status}</code>
                      </td>
                      <td>{o.meaning}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
