import { CopyCommand } from "../../components/CopyCommand";
import { StatusIndicator } from "../../components/StatusIndicator";
import { SYNTHETIC_DEMO, type CellStatus } from "../../lib/syntheticData";

interface LandingPageProps {
  onOpenWorkspace: () => void;
  onOpenDocs: () => void;
  onInspectCell: (cell: {
    testId: string;
    testLabel: string;
    defectId: string;
    rev: string;
    status: CellStatus;
    evidenceId?: string;
    note: string;
  }) => void;
}

export function LandingPage({
  onOpenWorkspace,
  onOpenDocs,
  onInspectCell,
}: LandingPageProps) {
  const scrollToQuickstart = () => {
    const el = document.getElementById("landing-quickstart");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="landing-page">
      <section className="landing-hero">
        <h1 className="landing-title">
          Investigate bugs across the history of software.
        </h1>
        <p className="landing-lead">
          When a bug is fixed today, developers write a regression test for it. BugRewind takes
          that test back to older versions of your code to measure when the bug first appeared,
          whether old code could even run the test, and how long it went unnoticed.
        </p>
        <div className="btn-row">
          <button type="button" className="btn btn-primary" onClick={onOpenWorkspace}>
            Try interactive demo
          </button>
          <button type="button" className="btn" onClick={scrollToQuickstart}>
            Run on your own repo
          </button>
          <button type="button" className="btn" onClick={onOpenDocs}>
            Full guide
          </button>
        </div>
      </section>

      <section
        id="landing-quickstart"
        className="landing-section"
        aria-labelledby="quickstart-heading"
      >
        <div className="section-header">
          <h2 id="quickstart-heading" className="section-title">
            How to use BugRewind (step by step)
          </h2>
          <span className="section-meta">Choose the path that matches what you want to do</span>
        </div>

        <div className="quickstart-grid">
          <div className="quickstart-card">
            <div className="quickstart-step-tag">Option A · No install</div>
            <h3 className="quickstart-card-title">Explore right here in your browser</h3>
            <p className="quickstart-card-desc">
              GitHub Pages hosts a static version of the workbench loaded with a sample project (
              <code>acme/auth-core</code>).
            </p>
            <ol className="docs-steps">
              <li>
                Click <strong>Try interactive demo</strong> to open the Observatory.
              </li>
              <li>
                Click any cell in the bug matrix (for example <strong>v1.1</strong>) to read its
                evidence in the side panel.
              </li>
              <li>
                Check <strong>Lifecycle timeline</strong> to see when the bug was introduced vs
                reported vs fixed.
              </li>
              <li>
                Use <strong>Reports and library</strong> to export CSV/Markdown/HTML or import a
                BugRewind investigation JSON file.
              </li>
            </ol>
            <div style={{ marginTop: "14px" }}>
              <button type="button" className="btn btn-primary" onClick={onOpenWorkspace}>
                Open demo workspace
              </button>
            </div>
          </div>

          <div className="quickstart-card">
            <div className="quickstart-step-tag">Option B · Your own Git repo</div>
            <h3 className="quickstart-card-title">Run the Python engine locally</h3>
            <p className="quickstart-card-desc">
              Browsers cannot read your local Git repos or start Docker containers. Run these
              exact commands on your machine:
            </p>
            <div className="quickstart-commands">
              <CopyCommand
                label="1. Clone the repository"
                command={"git clone https://github.com/adityadivine/BugRewind.git\ncd BugRewind"}
              />
              <CopyCommand
                label="2. Install engine dependencies (with uv)"
                command="uv --directory engine sync --extra api"
              />
              <CopyCommand
                label="3. Check Python, Git, and Docker"
                command="uv --directory engine run bugrewind doctor"
              />
              <CopyCommand
                label="4. Scan a Git repo (read-only)"
                command='uv --directory engine run bugrewind history scan ".." --max-commits 20'
                hint='Tests on BugRewind itself. For another repo, use its full quoted path (must contain a .git folder; relative paths run from inside engine/).'
              />
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="preview-heading">
        <div className="section-header">
          <h2 id="preview-heading" className="section-title">
            Interactive preview: reading the defect matrix
          </h2>
          <span className="section-meta">
            Sample data · click any cell to inspect its evidence inside the workspace
          </span>
        </div>
        <p className="prose" style={{ marginBottom: "12px" }}>
          Each row is a bug test written after a fix. Each column is an older saved version of the
          code (<code>v1.0</code> to <code>v1.4</code>). BugRewind never guesses skipped versions
          and never blames an old version when a feature did not exist yet.
        </p>
        <div className="preview-window">
          <div className="preview-window-bar">
            <span className="preview-window-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>
              <code>acme/auth-core</code> · Detectability matrix · Sample demo
            </span>
            <span>v1.0 to v1.4</span>
          </div>
          <div className="data-grid-wrap">
          <table className="data-grid">
            <thead>
              <tr>
                <th>Regression test (bug)</th>
                {SYNTHETIC_DEMO.repository.sampledRevisions.map((rev) => (
                  <th key={rev}>{rev}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SYNTHETIC_DEMO.matrix.map((row) => (
                <tr key={row.testId}>
                  <td>
                    <strong>{row.label}</strong>
                  </td>
                  {SYNTHETIC_DEMO.repository.sampledRevisions.map((rev) => {
                    const cell = row.cells[rev] ?? {
                      status: "UNTESTED" as CellStatus,
                      note: "Not executed (never interpolated).",
                    };
                    return (
                      <td key={rev} className="matrix-cell-td">
                        <button
                          type="button"
                          className="matrix-cell-btn"
                          onClick={() =>
                            onInspectCell({
                              testId: row.testId,
                              testLabel: row.label,
                              defectId: row.defectId,
                              rev,
                              status: cell.status,
                              evidenceId: cell.evidenceId,
                              note: cell.note,
                            })
                          }
                        >
                          <StatusIndicator status={cell.status} />
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="legend-strip legend-strip-grid" aria-label="Plain-English status legend">
            <span className="legend-item">
              <StatusIndicator status="PASS" /> <span>Test ran and passed</span>
            </span>
            <span className="legend-item">
              <StatusIndicator status="MATCHING_REGRESSION_FAILURE" />{" "}
              <span>Bug reproduced in this old version</span>
            </span>
            <span className="legend-item">
              <StatusIndicator status="INCOMPATIBLE" />{" "}
              <span>Feature did not exist yet in this version</span>
            </span>
            <span className="legend-item">
              <StatusIndicator status="UNTESTED" /> <span>Not run (never guessed)</span>
            </span>
          </div>
        </div>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="why-heading">
        <div className="section-header">
          <h2 id="why-heading" className="section-title">
            What you learn from this
          </h2>
        </div>
        <div className="overview-columns">
          <div className="overview-col">
            <h3>Testing blind spots</h3>
            <p>See which old versions missed a real bug and what kind of test would have caught it.</p>
          </div>
          <div className="overview-col">
            <h3>Real detection delay</h3>
            <p>Measure how long a bug existed before it was reported, backed by exact revisions.</p>
          </div>
          <div className="overview-col">
            <h3>Honest timelines</h3>
            <p>Keep candidate introduction, earliest observed failure, reporting, and repair separate.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
