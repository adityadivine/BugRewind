export type EpistemicCategory =
  | "OBSERVED"
  | "DOCUMENTED"
  | "DETERMINISTIC_FINDING"
  | "EXPERIMENTAL_FINDING"
  | "STATIC_INFERENCE"
  | "HEURISTIC_ASSOCIATION"
  | "AI_INTERPRETATION"
  | "HYPOTHESIS"
  | "UNKNOWN"
  | "INCONCLUSIVE";

export type CellStatus =
  | "PASS"
  | "MATCHING_REGRESSION_FAILURE"
  | "OTHER_ASSERTION_FAILURE"
  | "INCOMPATIBLE"
  | "INFRASTRUCTURE_FAILURE"
  | "FLAKY"
  | "SKIPPED"
  | "UNTESTED"
  | "UNKNOWN";

export interface DefectSummary {
  defectId: string;
  title: string;
  issueRef: string;
  fixClass: string;
  regressionTest: string;
  framework: string;
  earliestObservedRev: string | null;
  reportDate: string | null;
  repairDate: string | null;
  discoveryDate: string | null;
  opportunityDays: number | null;
  epistemicCategory: EpistemicCategory;
}

export interface MatrixRow {
  testId: string;
  label: string;
  defectId: string;
  cells: Record<string, { status: CellStatus; evidenceId?: string; note: string }>;
}

export interface LifecycleItem {
  eventType: string;
  date: string | null;
  label: string;
  epistemicCategory: EpistemicCategory;
}

export interface InvestigationBundle {
  schema_version: "1.0.0";
  investigation_id: string;
  repository_id: string;
  title: string;
  sourceKind: "synthetic_demo" | "imported";
  repository: {
    name: string;
    language: string;
    framework: string;
    historyScope: string;
    sampledRevisions: string[];
  };
  defects: DefectSummary[];
  matrix: MatrixRow[];
  lifecycle: LifecycleItem[];
}

export const SYNTHETIC_DEMO: InvestigationBundle = {
  schema_version: "1.0.0",
  investigation_id: "inv-synthetic-demo-01",
  repository_id: "repo-synthetic-auth",
  title: "Synthetic Archaeology Demo — Auth & Billing",
  sourceKind: "synthetic_demo",
  repository: {
    name: "acme/auth-core (SYNTHETIC DEMO)",
    language: "Python",
    framework: "pytest",
    historyScope: "v1.0 → v1.4 (5 sampled releases)",
    sampledRevisions: ["v1.0", "v1.1", "v1.2", "v1.3", "v1.4"],
  },
  defects: [
    {
      defectId: "def-auth-42",
      title: "Expired token accepted after clock skew",
      issueRef: "#42",
      fixClass: "DOCUMENTED_FIX",
      regressionTest: "tests/test_auth.py::test_issue_42_expired_token",
      framework: "pytest",
      earliestObservedRev: "v1.1",
      reportDate: "2026-06-20T00:00:00Z",
      repairDate: "2026-06-25T00:00:00Z",
      discoveryDate: null,
      opportunityDays: 156,
      epistemicCategory: "EXPERIMENTAL_FINDING",
    },
    {
      defectId: "def-cache-88",
      title: "Stale cache entry returned after invalidation",
      issueRef: "#88",
      fixClass: "STRONGLY_ASSOCIATED_FIX",
      regressionTest: "tests/test_cache.py::test_invalidate_evicts",
      framework: "pytest",
      earliestObservedRev: "v1.1",
      reportDate: "2026-04-12T00:00:00Z",
      repairDate: "2026-04-18T00:00:00Z",
      discoveryDate: null,
      opportunityDays: 64,
      epistemicCategory: "EXPERIMENTAL_FINDING",
    },
    {
      defectId: "def-sess-104",
      title: "Session expiration skipped on refresh",
      issueRef: "#104",
      fixClass: "DOCUMENTED_FIX",
      regressionTest: "tests/test_session.py::test_refresh_expiry",
      framework: "pytest",
      earliestObservedRev: "v1.2",
      reportDate: "2026-05-03T00:00:00Z",
      repairDate: "2026-05-10T00:00:00Z",
      discoveryDate: null,
      opportunityDays: 41,
      epistemicCategory: "EXPERIMENTAL_FINDING",
    },
  ],
  matrix: [
    {
      testId: "t-auth-42",
      label: "Authentication validation (#42)",
      defectId: "def-auth-42",
      cells: {
        "v1.0": { status: "PASS", evidenceId: "ev-a1", note: "Token rejected as expected." },
        "v1.1": { status: "MATCHING_REGRESSION_FAILURE", evidenceId: "ev-a2", note: "AssertionError: expired token accepted." },
        "v1.2": { status: "MATCHING_REGRESSION_FAILURE", evidenceId: "ev-a3", note: "AssertionError: expired token accepted." },
        "v1.3": { status: "MATCHING_REGRESSION_FAILURE", evidenceId: "ev-a4", note: "AssertionError: expired token accepted." },
        "v1.4": { status: "PASS", evidenceId: "ev-a5", note: "Fix commit restored expiry check." },
      },
    },
    {
      testId: "t-cache-88",
      label: "Cache invalidation (#88)",
      defectId: "def-cache-88",
      cells: {
        "v1.0": { status: "INCOMPATIBLE", evidenceId: "ev-c1", note: "MISSING_API: invalidate_key did not exist." },
        "v1.1": { status: "MATCHING_REGRESSION_FAILURE", evidenceId: "ev-c2", note: "AssertionError: stale entry returned." },
        "v1.2": { status: "MATCHING_REGRESSION_FAILURE", evidenceId: "ev-c3", note: "AssertionError: stale entry returned." },
        "v1.3": { status: "PASS", evidenceId: "ev-c4", note: "Passed in v1.3." },
        "v1.4": { status: "PASS", evidenceId: "ev-c5", note: "Passed in v1.4." },
      },
    },
    {
      testId: "t-sess-104",
      label: "Session expiration (#104)",
      defectId: "def-sess-104",
      cells: {
        "v1.0": { status: "UNTESTED", note: "Not executed — never interpolated." },
        "v1.1": { status: "PASS", evidenceId: "ev-s2", note: "Passed in v1.1." },
        "v1.2": { status: "MATCHING_REGRESSION_FAILURE", evidenceId: "ev-s3", note: "AssertionError: refreshed session stayed active." },
        "v1.3": { status: "PASS", evidenceId: "ev-s4", note: "Passed in v1.3." },
        "v1.4": { status: "PASS", evidenceId: "ev-s5", note: "Passed in v1.4." },
      },
    },
  ],
  lifecycle: [
    { eventType: "CANDIDATE_INTRODUCTION", date: "2026-01-10", label: "Candidate SZZ blame commit (not verified root cause)", epistemicCategory: "STATIC_INFERENCE" },
    { eventType: "OBSERVED_DETECTABILITY", date: "2026-01-15", label: "Earliest observed failing sampled release (v1.1)", epistemicCategory: "EXPERIMENTAL_FINDING" },
    { eventType: "DISCOVERY", date: null, label: "Actual discovery date unknown (not fabricated)", epistemicCategory: "UNKNOWN" },
    { eventType: "REPORT_CREATED", date: "2026-06-20", label: "Earliest documented issue report (#42)", epistemicCategory: "DOCUMENTED" },
    { eventType: "FIX_COMMIT", date: "2026-06-25", label: "Documented repair commit applied", epistemicCategory: "DOCUMENTED" },
    { eventType: "REGRESSION_TEST_INTRO", date: "2026-06-25", label: "Regression test introduced alongside fix", epistemicCategory: "DOCUMENTED" },
  ],
};
