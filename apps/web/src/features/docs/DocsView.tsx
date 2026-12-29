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

interface FeatureDoc {
  id: string;
  tab: DocsTargetTab;
  title: string;
  group: string;
  purpose: string;
  steps: string[];
  note: string;
}

const FEATURES: FeatureDoc[] = [
  {
    id: "observatory",
    tab: "overview",
    title: "Observatory",
    group: "Workspace",
    purpose:
      "The main landing workspace for the active investigation. It summarizes the repository, sampled revision range, observed cell coverage, candidate defects, and whether BugRewind is running in Static Mode or connected to a local Python engine.",
    steps: [
      "Check the summary strip to confirm whether the active dataset is the synthetic demo or an imported JSON bundle.",
      "Review the Historical defect landscape table to spot which regression tests passed, failed with a matching defect signature, hit API incompatibility, or remained untested at each revision.",
      "Click any cell in the landscape table to jump straight to that observation in the Detectability matrix with its Evidence inspector open.",
      "Click any row in Defects under investigation to open its full metadata in Defects and tests.",
    ],
    note: "Retrospective detectability shows what a later regression test can observe in older code; it does not prove developers could have foreseen that test at the time.",
  },
  {
    id: "defects",
    tab: "defects",
    title: "Defects and tests",
    group: "Analysis",
    purpose:
      "A master-detail catalog of every defect in the active investigation, linking each issue reference to its repair association class, regression test identifier, epistemic category, and key dates.",
    steps: [
      "Click any defect row in the left table to populate the details pane on the right.",
      "Inspect the Regression test path, Fix association (for example DOCUMENTED_FIX vs STRONGLY_ASSOCIATED_FIX), and Earliest observed revision.",
      "Notice that Actual discovery date is kept explicitly as UNKNOWN whenever no primary evidence establishes when someone first became aware of the bug.",
      "Select Open in transplantation lab to load that defect's regression test directly into the experiment planner.",
    ],
    note: "BugRewind never fabricates missing discovery dates or treats a candidate fix commit as automatically verified.",
  },
  {
    id: "matrix",
    tab: "matrix",
    title: "Detectability matrix",
    group: "Analysis",
    purpose:
      "The core analytical instrument mapping regression tests (rows) against sampled historical revisions (columns), paired with a persistent right-side Evidence inspector.",
    steps: [
      "Use the Filter tests search box to narrow rows by defect title, issue reference, or defect ID.",
      "Use the outcome dropdown to show only rows containing a specific status (for example Defect detected or API incompatible).",
      "Click any cell to highlight it and populate the Evidence inspector with its Evidence record ID, outcome classification, analysis note, and scientific caveat.",
      "Click Export CSV in the command bar to download the matrix safely with CSV formula-injection protection.",
    ],
    note: "Untested cells are never interpolated between neighboring passing or failing revisions.",
  },
  {
    id: "lifecycle",
    tab: "lifecycle",
    title: "Lifecycle timeline",
    group: "Analysis",
    purpose:
      "Separates distinct historical milestones along a chronological table so candidate introduction, observed detectability, discovery, reporting, repair, and regression test introduction are never conflated.",
    steps: [
      "Scan the Date column to compare when a candidate commit was authored versus when the defect was first reported and repaired.",
      "Click any event row to inspect its event type, recorded date, summary, and epistemic category in the Event details panel.",
      "Use the Epistemic category column to distinguish STATIC_INFERENCE (such as SZZ blame) from DOCUMENTED facts and EXPERIMENTAL_FINDING observations.",
    ],
    note: "An SZZ candidate introducing commit is a static hypothesis, not proof of root cause.",
  },
  {
    id: "debt",
    tab: "debt",
    title: "Detection debt",
    group: "Analysis",
    purpose:
      "Tracks retrospective opportunity windows: the elapsed days between the earliest sampled failing revision and the earliest documented report or repair date.",
    steps: [
      "Compare the Observed opportunity (days) column across defects alongside Earliest sampled rev, Report date, and Repair date.",
      "Interpret opportunity windows strictly as lower-bound retrospective observations tied to the sampled revisions.",
      "Verify that missing dates remain explicitly labeled UNKNOWN rather than estimated.",
    ],
    note: "Detection debt measures retrospective opportunity, not developer fault or historical foreseeability.",
  },
  {
    id: "transplant",
    tab: "transplant",
    title: "Transplantation lab",
    group: "Experiments",
    purpose:
      "Builds an immutable experiment protocol preview before running a historical regression test against an earlier revision in an isolated container.",
    steps: [
      "Choose a Regression test, a Target revision, and an Adaptation mode: EXACT (assertions untouched), MECHANICAL_ADAPTATION (deterministic tracked edits), or ASSISTED_ADAPTATION (explicitly approved edits).",
      "Review the Immutable experiment protocol summary confirming network=none, read-only root filesystem, and non-root container user 65534:65534.",
      "Check the human confirmation box. Changing any test, revision, or mode automatically resets approval.",
      "When running in Static Mode (GitHub Pages), the Run button stays disabled by design. Connect a local BugRewind engine with Docker or Podman isolation in Engine and settings to execute real isolated experiments.",
    ],
    note: "Automated tools and AI assistants can never grant experiment approval or bypass container isolation.",
  },
  {
    id: "crossrepo",
    tab: "crossrepo",
    title: "Cross-repository analysis",
    group: "Research",
    purpose:
      "Displays an illustrative pooled comparison across multiple repositories showing explicit defect counts, executable/sampled denominators, and compatibility ratios.",
    steps: [
      "Compare per-repository Executable / sampled counts alongside Compatibility ratio.",
      "Check the Pooled total row to verify that ratios are computed from explicit denominators rather than unweighted averages.",
    ],
    note: "Values shown in Static Mode are clearly labeled synthetic illustrative data. Cross-repository correlations do not imply causation.",
  },
  {
    id: "library",
    tab: "library",
    title: "Reports and library",
    group: "Research",
    purpose:
      "Imports portable BugRewind investigation bundles (schema_version 1.0.0) and exports the active investigation in four safe formats.",
    steps: [
      "Click Export JSON for a portable machine-readable investigation bundle.",
      "Click Export CSV for a spreadsheet-ready detectability matrix guarded against formula injection.",
      "Click Export Markdown for a readable research summary ready for pull requests or documentation.",
      "Click Export safe HTML for a self-contained HTML report with all untrusted strings escaped.",
      "Click Import JSON to load your own investigation file generated by the local CLI/engine; invalid bundles display an inline error banner.",
      "Click Reset demo to return to the built-in synthetic demonstration at any time.",
    ],
    note: "All import and export operations run locally in your browser; nothing is uploaded to external servers.",
  },
  {
    id: "ai",
    tab: "ai",
    title: "AI assistant",
    group: "Assistant",
    purpose:
      "Provides grounded, historical-cutoff-filtered evidence retrieval. In Static Mode it runs deterministically in the browser with zero cloud APIs; when connected to a local engine it can synthesize results using your own local Ollama model.",
    steps: [
      "Enter a keyword in Investigation query (for example token, cache, or repair commit).",
      "Set a Historical knowledge cutoff date to exclude any evidence dated after that day.",
      "Click Retrieve grounded evidence to view matching citations tagged with their date and epistemic category.",
      "If no evidence exists on or before the cutoff date, the assistant explicitly abstains rather than leaking future facts.",
    ],
    note: "The AI assistant never downloads model weights automatically, never calls paid APIs, and cannot approve or run experiments.",
  },
  {
    id: "settings",
    tab: "settings",
    title: "Engine and settings",
    group: "System",
    purpose:
      "Connects the web workbench to a local loopback BugRewind Python engine (127.0.0.1 / localhost), displays local CLI quickstart commands, and switches between Light mode (default) and Neutral Graphite Dark mode.",
    steps: [
      "Run bugrewind doctor in your terminal to verify Git, Python, and Docker/Podman availability.",
      "Run a read-only history scan with bugrewind history scan . --max-commits 50.",
      "Start the loopback API with bugrewind serve --host 127.0.0.1 and paste the printed session token into Ephemeral bearer token.",
      "Click Connect local engine. Tokens remain strictly in browser memory and are never saved to localStorage.",
      "Use the Appearance controls (or the Light/Dark button in the top bar) to toggle themes.",
    ],
    note: "BugRewind binds strictly to loopback and exposes no arbitrary shell execution endpoints.",
  },
];

const OUTCOMES: Array<{ status: CellStatus; meaning: string }> = [
  {
    status: "PASS",
    meaning: "The test executed in the target revision and passed all assertions.",
  },
  {
    status: "MATCHING_REGRESSION_FAILURE",
    meaning:
      "The test failed with a failure signature matching the investigated defect (retrospectively detectable).",
  },
  {
    status: "OTHER_ASSERTION_FAILURE",
    meaning:
      "An assertion failed, but its signature does not match the target defect. Not counted as defect detection.",
  },
  {
    status: "INCOMPATIBLE",
    meaning:
      "The historical revision lacks a required API, signature, or fixture to run the test.",
  },
  {
    status: "INFRASTRUCTURE_FAILURE",
    meaning:
      "Execution failed due to environment, timeout, or container issues rather than product behavior.",
  },
  {
    status: "FLAKY",
    meaning: "Repeated runs produced inconsistent outcomes.",
  },
  {
    status: "SKIPPED",
    meaning: "The test was explicitly skipped by the test runner or configuration.",
  },
  {
    status: "UNTESTED",
    meaning: "No observation was recorded for this revision. Never interpolated.",
  },
  {
    status: "UNKNOWN",
    meaning: "Outcome could not be reliably classified from the available evidence.",
  },
];

const EPISTEMIC_CATEGORIES: Array<[string, string]> = [
  ["OBSERVED", "Directly recorded from an executed artifact or Git object."],
  ["DOCUMENTED", "Stated in a retrievable source such as an issue, PR, or commit message."],
  ["DETERMINISTIC_FINDING", "Produced by a repeatable deterministic parser or rule."],
  ["EXPERIMENTAL_FINDING", "Observed by executing a regression test in an isolated workspace."],
  ["STATIC_INFERENCE", "Inferred from source history or blame without runtime confirmation."],
  ["HEURISTIC_ASSOCIATION", "Linked by textual or temporal heuristic rather than explicit reference."],
  ["AI_INTERPRETATION", "Generated by an optional local AI model; never authoritative evidence."],
  ["HYPOTHESIS", "Testable claim awaiting supporting or refuting evidence."],
  ["UNKNOWN", "Information is unavailable and intentionally not fabricated."],
  ["INCONCLUSIVE", "Available evidence does not support a single conclusion."],
];

export function DocsView({ onNavigate }: DocsViewProps) {
  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Documentation</h1>
          <p className="page-subtitle">
            Complete guide to every workspace in BugRewind, how to use each feature, how outcomes
            are classified, and how to connect the local Python engine.
          </p>
        </div>
        <span className="page-context">Static mode &amp; Connected mode</span>
      </div>

      <div className="command-bar" role="toolbar" aria-label="Documentation actions">
        <div className="command-bar-left">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate("overview")}
          >
            Back to observatory
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => onNavigate("matrix")}
          >
            Try detectability matrix
          </button>
          <button
            type="button"
            className="btn btn-subtle"
            onClick={() => onNavigate("settings")}
          >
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
            Source on GitHub
          </a>
        </div>
      </div>

      <div className="docs-layout">
        <nav className="docs-toc" aria-label="Documentation sections">
          <div className="nav-group-label">Getting started</div>
          <a
            className="docs-toc-link"
            href="#doc-modes"
            onClick={(e) => scrollToSection(e, "doc-modes")}
          >
            Static vs connected mode
          </a>
          <div className="nav-group-label" style={{ marginTop: "10px" }}>
            Features
          </div>
          {FEATURES.map((f) => (
            <a
              key={f.id}
              className="docs-toc-link"
              href={`#doc-${f.id}`}
              onClick={(e) => scrollToSection(e, `doc-${f.id}`)}
            >
              {f.title}
            </a>
          ))}
          <div className="nav-group-label" style={{ marginTop: "10px" }}>
            Reference
          </div>
          <a
            className="docs-toc-link"
            href="#doc-outcomes"
            onClick={(e) => scrollToSection(e, "doc-outcomes")}
          >
            Outcome statuses
          </a>
          <a
            className="docs-toc-link"
            href="#doc-epistemic"
            onClick={(e) => scrollToSection(e, "doc-epistemic")}
          >
            Epistemic categories
          </a>
          <a
            className="docs-toc-link"
            href="#doc-cli"
            onClick={(e) => scrollToSection(e, "doc-cli")}
          >
            Local CLI reference
          </a>
        </nav>

        <div className="docs-content">
          <section id="doc-modes" className="docs-section">
            <h2 className="section-title">Static mode vs connected mode</h2>
            <p className="prose" style={{ marginTop: "6px" }}>
              BugRewind runs in two modes using the same interface. You can explore the public
              website immediately with zero setup, or connect a local Python engine when you want
              to scan real repositories and execute isolated experiments.
            </p>
            <div className="data-grid-wrap" style={{ marginTop: "12px" }}>
              <table className="data-grid">
                <thead>
                  <tr>
                    <th>Mode</th>
                    <th>Data source</th>
                    <th>Executes tests?</th>
                    <th>Setup required</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <strong>Static mode</strong> (default on GitHub Pages)
                    </td>
                    <td>Built-in synthetic demo or an imported JSON investigation bundle</td>
                    <td>No (read-only exploration and safe exports)</td>
                    <td>None (works offline in your browser)</td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Connected mode</strong> (local engine)
                    </td>
                    <td>Your local SQLite store and Git repository scans via loopback API</td>
                    <td>
                      Only inside isolated Docker/Podman containers after explicit human approval
                    </td>
                    <td>
                      <code>bugrewind serve --host 127.0.0.1</code> + ephemeral bearer token
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {FEATURES.map((f) => (
            <section key={f.id} id={`doc-${f.id}`} className="docs-section">
              <div className="section-header">
                <div>
                  <h2 className="section-title">{f.title}</h2>
                  <span className="section-meta">{f.group}</span>
                </div>
                <button
                  type="button"
                  className="btn"
                  onClick={() => onNavigate(f.tab)}
                >
                  Open {f.title}
                </button>
              </div>
              <p className="prose">{f.purpose}</p>
              <h3 className="docs-subheading">How to use it</h3>
              <ol className="docs-steps">
                {f.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <div className="info-box" style={{ marginTop: "10px" }}>
                <span className="field-label">Important note: </span>
                <span className="field-hint" style={{ color: "var(--text-primary)" }}>
                  {f.note}
                </span>
              </div>
            </section>
          ))}

          <section id="doc-outcomes" className="docs-section">
            <h2 className="section-title">Outcome statuses</h2>
            <p className="prose" style={{ marginTop: "6px" }}>
              Every cell in the Observatory landscape and Detectability matrix uses an inline icon
              paired with neutral text rather than colored pill badges. Scientifically distinct
              states are never merged.
            </p>
            <div className="data-grid-wrap" style={{ marginTop: "12px" }}>
              <table className="data-grid">
                <thead>
                  <tr>
                    <th>Status indicator</th>
                    <th>Contract code</th>
                    <th>Meaning</th>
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

          <section id="doc-epistemic" className="docs-section">
            <h2 className="section-title">Epistemic categories</h2>
            <p className="prose" style={{ marginTop: "6px" }}>
              Every claim, lifecycle event, and evidence citation carries an explicit epistemic
              category so observed facts, static inferences, and hypotheses stay visibly separate.
            </p>
            <div className="data-grid-wrap" style={{ marginTop: "12px" }}>
              <table className="data-grid">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Definition</th>
                  </tr>
                </thead>
                <tbody>
                  {EPISTEMIC_CATEGORIES.map(([cat, desc]) => (
                    <tr key={cat}>
                      <td>
                        <code>{cat}</code>
                      </td>
                      <td>{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section id="doc-cli" className="docs-section">
            <h2 className="section-title">Local CLI reference</h2>
            <p className="prose" style={{ marginTop: "6px" }}>
              Run these commands locally from your environment when using the Python engine.
              Untrusted repositories are never modified during read-only inspection.
            </p>
            <div className="cli-grid">
              <div className="cli-block">
                <div className="cli-label">Check environment &amp; isolation</div>
                <code className="cli-cmd">bugrewind doctor</code>
              </div>
              <div className="cli-block">
                <div className="cli-label">Read-only Git history scan</div>
                <code className="cli-cmd">bugrewind history scan . --max-commits 50</code>
              </div>
              <div className="cli-block">
                <div className="cli-label">Start loopback API server</div>
                <code className="cli-cmd">bugrewind serve --host 127.0.0.1</code>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
