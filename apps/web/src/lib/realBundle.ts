import type {
  CommitAnalysisResult,
  HistoryScanResult,
  RepositoryRecord,
} from "./engineClient";
import type {
  CellStatus,
  DefectSummary,
  InvestigationBundle,
  LifecycleItem,
  MatrixRow,
} from "./syntheticData";

const FIX_PREFIX_RE = /^fix(?:\([^)]+\))?:/i;

/**
 * Build an honest InvestigationBundle from a real local repository scan.
 * Never fabricates test executions, discovery dates, or opportunity windows.
 */
export function buildBundleFromRealScan(
  repo: RepositoryRecord,
  history: HistoryScanResult,
  analyses: Record<string, CommitAnalysisResult> = {}
): InvestigationBundle {
  const revisions = history.revisions;
  // Spread up to 5 sampled revisions evenly across the full scanned history
  // (oldest -> newest) so sweeps span pre-fix and post-fix commits rather
  // than only sampling the newest HEAD commits.
  const sampled: string[] = [];
  if (revisions.length <= 5) {
    for (const r of [...revisions].reverse()) {
      const shortSha = r.sha.slice(0, 8);
      if (!sampled.includes(shortSha)) sampled.push(shortSha);
    }
  } else {
    const oldestFirst = [...revisions].reverse();
    const lastIdx = oldestFirst.length - 1;
    const count = 5;
    for (let i = 0; i < count; i += 1) {
      const idx = Math.round((i * lastIdx) / (count - 1));
      const shortSha = oldestFirst[idx].sha.slice(0, 8);
      if (!sampled.includes(shortSha)) sampled.push(shortSha);
    }
  }

  const fixRevs = revisions.filter((r) => FIX_PREFIX_RE.test(r.subject));
  const defectSourceRevs = fixRevs.length > 0 ? fixRevs : revisions.slice(0, 5);

  const defects: DefectSummary[] = defectSourceRevs.map((rev) => {
    const analysis = analyses[rev.sha];
    const firstTest = analysis?.discovered_tests[0];
    const issueTag = rev.issue_refs && rev.issue_refs.length > 0 ? ` (${rev.issue_refs.join(", ")})` : "";
    return {
      defectId: `commit-${rev.sha.slice(0, 8)}`,
      issueRef: rev.sha.slice(0, 8),
      title: `${rev.subject}${issueTag}`,
      fixClass: FIX_PREFIX_RE.test(rev.subject) ? "CANDIDATE_FIX" : "SCANNED_COMMIT",
      regressionTest: firstTest
        ? `${firstTest.file_path}::${firstTest.symbol_name}`
        : analysis
          ? "No test file modified in commit"
          : "Run 'Analyze bug' in Engine and settings",
      framework: firstTest?.framework ?? "unknown",
      earliestObservedRev: null,
      reportDate: null,
      repairDate: rev.author_timestamp,
      discoveryDate: null,
      opportunityDays: null,
      epistemicCategory: "DOCUMENTED",
    };
  });

  const matrix: MatrixRow[] = defectSourceRevs.map((rev) => {
    const cells: Record<string, { status: CellStatus; evidenceId?: string; note: string }> = {};
    for (const shortSha of sampled) {
      cells[shortSha] = {
        status: "UNTESTED",
        note: "Real commit scanned. Container test execution has not been run yet (never fabricated).",
      };
    }
    return {
      testId: `t-${rev.sha.slice(0, 8)}`,
      label: `${rev.subject.slice(0, 46)}${rev.subject.length > 46 ? "..." : ""} (${rev.sha.slice(0, 8)})`,
      defectId: `commit-${rev.sha.slice(0, 8)}`,
      cells,
    };
  });

  const lifecycle: LifecycleItem[] = [];
  for (const rev of defectSourceRevs.slice(0, 12)) {
    const analysis = analyses[rev.sha];
    if (analysis) {
      for (const cand of analysis.introduction_candidates.slice(0, 2)) {
        lifecycle.push({
          eventType: "CANDIDATE_INTRODUCTION",
          date: cand.candidate_date ? cand.candidate_date.slice(0, 10) : null,
          label: `SZZ candidate ${cand.candidate_commit_sha.slice(0, 8)} for ${rev.sha.slice(0, 8)}: ${cand.candidate_subject || "(no subject)"}`,
          epistemicCategory: "STATIC_INFERENCE",
        });
      }
    }
    lifecycle.push({
      eventType: FIX_PREFIX_RE.test(rev.subject) ? "CANDIDATE_FIX_COMMIT" : "COMMIT_RECORDED",
      date: rev.author_timestamp.slice(0, 10),
      label: `${rev.sha.slice(0, 8)}: ${rev.subject}`,
      epistemicCategory: "DOCUMENTED",
    });
  }

  lifecycle.push({
    eventType: "DISCOVERY",
    date: null,
    label: "Actual defect discovery dates unknown (never fabricated).",
    epistemicCategory: "UNKNOWN",
  });

  const detectedFrameworks = new Set<string>();
  for (const a of Object.values(analyses)) {
    for (const t of a.discovered_tests) {
      if (t.framework && t.framework !== "unknown") detectedFrameworks.add(t.framework);
    }
  }

  return {
    schema_version: "1.0.0",
    investigation_id: `inv-${repo.repository_id}`,
    repository_id: repo.repository_id,
    title: `${repo.name} (Real local scan)`,
    sourceKind: "imported",
    repository: {
      name: repo.name,
      language: repo.default_branch ? `branch: ${repo.default_branch}` : "Git repository",
      framework:
        detectedFrameworks.size > 0
          ? Array.from(detectedFrameworks).join(", ")
          : "Not yet executed",
      historyScope: `${revisions.length}${history.truncated ? "+" : ""} scanned commits (HEAD ${repo.head_commit?.slice(0, 8) ?? "unknown"})`,
      sampledRevisions: sampled,
    },
    defects,
    matrix,
    lifecycle,
  };
}
