export function App() {
  return (
    <div className="app-shell">
      <header className="header">
        <div className="brand">
          <h1>BugRewind</h1>
          <p className="tagline">Rewind history. Rediscover bugs. Rethink detection.</p>
        </div>
        <span className="badge" data-testid="mode-badge">
          Static Mode — Local Foundation (M01)
        </span>
      </header>

      <main>
        <section className="panel" aria-labelledby="mission-heading">
          <h2 id="mission-heading">Software Archaeology &amp; Retrospective Defect Detection</h2>
          <p>
            BugRewind reconstructs historical defect lifecycles from real Git history, transplants
            regression tests into earlier revisions under controlled isolation, and measures the
            observable gap between defect introduction, detectability, reporting, and repair.
          </p>
          <p>
            Quick start: <code>bugrewind doctor</code>
          </p>
        </section>

        <section className="panel" aria-labelledby="matrix-heading">
          <h2 id="matrix-heading">Illustrative Synthetic Detectability Matrix</h2>
          <p className="tagline">
            Synthetic preview only — no live repository experiments executed in static mode.
          </p>
          <div className="matrix-wrap">
            <table>
              <thead>
                <tr>
                  <th>Regression Test</th>
                  <th>v1.0</th>
                  <th>v1.1</th>
                  <th>v1.2</th>
                  <th>v1.3</th>
                  <th>v1.4</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Authentication validation</td>
                  <td className="cell-pass">PASS</td>
                  <td className="cell-fail">FAIL</td>
                  <td className="cell-fail">FAIL</td>
                  <td className="cell-fail">FAIL</td>
                  <td className="cell-pass">PASS</td>
                </tr>
                <tr>
                  <td>Cache invalidation</td>
                  <td className="cell-incompat">API-</td>
                  <td className="cell-fail">FAIL</td>
                  <td className="cell-fail">FAIL</td>
                  <td className="cell-pass">PASS</td>
                  <td className="cell-pass">PASS</td>
                </tr>
                <tr>
                  <td>Session expiration</td>
                  <td className="cell-unknown">?</td>
                  <td className="cell-pass">PASS</td>
                  <td className="cell-fail">FAIL</td>
                  <td className="cell-pass">PASS</td>
                  <td className="cell-pass">PASS</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
