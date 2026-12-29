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
  return (
    <div className="landing-page">
      <section className="landing-hero">
        <p className="landing-kicker">Software archaeology and retrospective defect lab</p>
        <h1 className="landing-title">
          Investigate bugs across the history of software.
        </h1>
        <p className="landing-lead">
          When developers fix a bug today, they write a test for it. BugRewind takes that test
          back in time to older versions of the software to see when the bug first appeared,
          whether the old code can run the test, and how long the bug went unnoticed.
        </p>
        <div className="btn-row">
          <button type="button" className="btn btn-primary" onClick={onOpenWorkspace}>
            Open workspace
          </button>
          <button type="button" className="btn" onClick={onOpenDocs}>
            Read documentation
          </button>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="plain-heading">
        <div className="section-header">
          <h2 id="plain-heading" className="section-title">
            Why BugRewind matters
          </h2>
        </div>
        <div className="overview-columns">
          <div className="overview-col">
            <h3>1. Catch blind spots in your testing</h3>
            <p>
              If a bug lived in your code for months before anyone noticed, BugRewind shows why
              your old tests missed it so you know what tests to write earlier next time.
            </p>
          </div>
          <div className="overview-col">
            <h3>2. Measure how long bugs actually hide</h3>
            <p>
              Instead of guessing, you get hard evidence of how many days and releases a bug
              existed before it was reported and fixed.
            </p>
          </div>
          <div className="overview-col">
            <h3>3. Separate when it broke from when we noticed</h3>
            <p>
              Helps teams understand the real timeline of a bug, not just the date a user finally
              complained.
            </p>
          </div>
          <div className="overview-col">
            <h3>4. Safe and honest</h3>
            <p>
              Runs old code in isolated containers and never fakes results when an old version
              lacked a feature (API incompatible) or was skipped (Untested).
            </p>
          </div>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="preview-heading">
        <div className="section-header">
          <h2 id="preview-heading" className="section-title">
            Interactive preview: historical defect landscape
          </h2>
          <span className="section-meta">
            Synthetic demo data · click any cell to open it in the Evidence inspector
          </span>
        </div>
        <div className="data-grid-wrap">
          <table className="data-grid">
            <thead>
              <tr>
                <th>Regression test</th>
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
        </div>
      </section>

      <section className="landing-section" aria-labelledby="pillars-heading">
        <div className="section-header">
          <h2 id="pillars-heading" className="section-title">
            Core capabilities
          </h2>
        </div>
        <div className="overview-columns">
          <div className="overview-col">
            <h3>Defect archaeology</h3>
            <p>
              Connects Git history, issue reports, repair commits, regression tests, and
              conservative SZZ-style introducing candidates without treating heuristics as
              confirmed root causes.
            </p>
          </div>
          <div className="overview-col">
            <h3>Controlled transplantation</h3>
            <p>
              Executes untrusted tests only inside hardened Docker or Podman containers (non-root
              UID 65534, read-only workspace, no network) after explicit human approval of an
              immutable plan.
            </p>
          </div>
          <div className="overview-col">
            <h3>Epistemic discipline</h3>
            <p>
              Distinguishes retrospective detectability from historical foreseeability, leaves
              untested matrix cells uninterpolated, and preserves unknown discovery dates
              explicitly.
            </p>
          </div>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="workflow-heading">
        <div className="section-header">
          <h2 id="workflow-heading" className="section-title">
            How an investigation works
          </h2>
        </div>
        <div className="data-grid-wrap">
          <table className="data-grid">
            <thead>
              <tr>
                <th>Step</th>
                <th>Stage</th>
                <th>What happens</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <code>01</code>
                </td>
                <td>
                  <strong>Read-only history scan</strong>
                </td>
                <td>
                  Inspects Git commits, repair patches, and regression tests without modifying the
                  target repository.
                </td>
              </tr>
              <tr>
                <td>
                  <code>02</code>
                </td>
                <td>
                  <strong>Test reconstruction</strong>
                </td>
                <td>
                  Extracts the regression test and checks static API compatibility across sampled
                  historical revisions.
                </td>
              </tr>
              <tr>
                <td>
                  <code>03</code>
                </td>
                <td>
                  <strong>Isolated execution</strong>
                </td>
                <td>
                  After human approval of the immutable plan, runs the test in an offline container
                  and classifies the failure signature.
                </td>
              </tr>
              <tr>
                <td>
                  <code>04</code>
                </td>
                <td>
                  <strong>Detectability and debt</strong>
                </td>
                <td>
                  Records observed detectability, lifecycle timestamps, and retrospective
                  opportunity intervals with explicit uncertainty.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
