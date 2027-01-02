import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { CopyCommand } from "../components/CopyCommand";
import { ProgressBar } from "../components/ProgressBar";
import {
  BeakerIcon,
  BookIcon,
  BrandIcon,
  BugIcon,
  ClockIcon,
  CompareIcon,
  CrawlingBug,
  FolderIcon,
  GridIcon,
  HomeIcon,
  SearchIcon,
  SettingsIcon,
  TimelineIcon,
} from "../components/Icons";
import { STATUS_META, StatusIndicator } from "../components/StatusIndicator";
import { AiWorkspace } from "../features/ai/AiWorkspace";
import { ContactView } from "../features/contact/ContactView";
import { DocsView } from "../features/docs/DocsView";
import { LandingPage } from "../features/landing/LandingPage";
import {
  analyzeLocalCommit,
  createExperimentPlan,
  cancelEngineJob,
  fetchEngineCapabilities,
  fetchEngineHealth,
  fetchEngineJobs,
  fetchJobEvents,
  inspectLocalRepository,
  runTransplantedExperiment,
  scanLocalHistory,
  sweepTransplantedExperimentStream,
  type CommitAnalysisResult,
  type EngineCapabilities,
  type EngineJobRecord,
  type ExperimentPlanResult,
  type ExperimentRunResult,
  type ExperimentSweepResult,
  type HistoryScanResult,
  type RepositoryRecord,
  type SweepProgressEvent,
} from "../lib/engineClient";
import { buildBundleFromRealScan } from "../lib/realBundle";
import {
  exportDetectabilityCsv,
  exportMarkdownReport,
  exportSafeHtmlReport,
} from "../lib/reports";
import {
  SYNTHETIC_DEMO,
  type CellStatus,
  type DefectSummary,
  type InvestigationBundle,
  type LifecycleItem,
} from "../lib/syntheticData";

type TabId =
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
  | "docs"
  | "contact"
  | "product";

interface SelectedCell {
  testId: string;
  testLabel: string;
  defectId: string;
  rev: string;
  status: CellStatus;
  evidenceId?: string;
  note: string;
}

const NAV_GROUPS: Array<[string, Array<[TabId, string, ReactNode]>]> = [
  ["Start", [["overview", "Observatory", <HomeIcon key="i" />]]],
  [
    "Investigate",
    [
      ["matrix", "Detectability matrix", <GridIcon key="i" />],
      ["defects", "Defects and tests", <BugIcon key="i" />],
      ["lifecycle", "Lifecycle timeline", <TimelineIcon key="i" />],
      ["debt", "Detection debt", <ClockIcon key="i" />],
    ],
  ],
  [
    "Run and export",
    [
      ["transplant", "Transplantation lab", <BeakerIcon key="i" />],
      ["library", "Reports and library", <FolderIcon key="i" />],
      ["ai", "AI assistant", <SearchIcon key="i" />],
    ],
  ],
  [
    "Compare and setup",
    [
      ["crossrepo", "Cross-repository", <CompareIcon key="i" />],
      ["settings", "Engine and settings", <SettingsIcon key="i" />],
    ],
  ],
];

const ALL_STATUSES: CellStatus[] = [
  "PASS",
  "MATCHING_REGRESSION_FAILURE",
  "OTHER_ASSERTION_FAILURE",
  "INCOMPATIBLE",
  "INFRASTRUCTURE_FAILURE",
  "FLAKY",
  "SKIPPED",
  "UNTESTED",
  "UNKNOWN",
];

function downloadText(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const VALID_TABS: TabId[] = [
  "overview",
  "defects",
  "matrix",
  "lifecycle",
  "debt",
  "transplant",
  "crossrepo",
  "library",
  "ai",
  "settings",
  "docs",
  "contact",
  "product",
];

interface RouteState {
  landing: boolean;
  tab: TabId;
  idx: number;
}

function isLocalDevHost(): boolean {
  try {
    return (
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1"
    );
  } catch {
    return false;
  }
}

function parseHashRoute(hash: string): { landing: boolean; tab: TabId } {
  const raw = hash.replace(/^#\/?/, "").trim() as TabId;
  if (VALID_TABS.includes(raw)) {
    return { landing: false, tab: raw };
  }
  // When opening a fresh local dev URL (no explicit hash), go straight to
  // Engine and settings so terminal users skip the static demo landing page.
  if (hash === "" && isLocalDevHost()) {
    return { landing: false, tab: "settings" };
  }
  return { landing: true, tab: "overview" };
}

function readHistoryIdx(): number {
  try {
    const s = window.history.state as { idx?: unknown } | null;
    if (s && typeof s.idx === "number" && Number.isFinite(s.idx) && s.idx >= 0) {
      return s.idx;
    }
  } catch {
    // ignore
  }
  return 0;
}

function scrollPageToTop() {
  try {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  } catch {
    // ignore
  }
}

function getInitialTheme(): "light" | "dark" {
  try {
    const saved = window.localStorage.getItem("bugrewind-theme");
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // ignore storage errors
  }
  return "light";
}

function explainUnknownDefect(
  defectId: string,
  matrix: InvestigationBundle["matrix"]
): { kind: "untested" | "all_passed" | "non_assertion_error"; message: string } | null {
  const row = matrix.find((m) => m.defectId === defectId);
  if (!row) {
    return {
      kind: "untested",
      message:
        "We haven't tested this bug yet, so we don't know when it started. Click Open in transplantation lab below, check the box, and click Sweep all revisions in Docker.",
    };
  }
  const statuses = Object.values(row.cells).map((c) => c.status);
  const tested = statuses.filter((s) => s !== "UNTESTED");
  if (tested.length === 0) {
    return {
      kind: "untested",
      message:
        "We haven't tested this bug yet, so we don't know when it started. Click Open in transplantation lab below, check the box, and click Sweep all revisions in Docker.",
    };
  }
  const passed = tested.filter((s) => s === "PASS").length;
  const failing = tested.filter((s) => s === "MATCHING_REGRESSION_FAILURE").length;
  if (passed === tested.length) {
    return {
      kind: "all_passed",
      message: `All ${passed} version${passed === 1 ? "" : "s"} we tested passed. That usually means we only checked newer code after the bug was already fixed. Go to Engine and settings and click Scan local repository again to include older versions, or paste an older commit code in Transplantation lab.`,
    };
  }
  if (failing === 0) {
    return {
      kind: "non_assertion_error",
      message:
        "The test could not run properly yet (usually missing packages like node_modules or pytest). Open Transplantation lab and follow the fix box shown under the error.",
    };
  }
  return null;
}

function ImportFailureGuide({
  repoName,
  repoPath,
  testFilePath,
  outputExcerpt,
  onUseImage,
}: {
  repoName: string;
  repoPath: string;
  testFilePath: string;
  outputExcerpt?: string;
  onUseImage: (imageTag: string) => void;
}) {
  const [pyPackaging, setPyPackaging] = useState<"requirements" | "pyproject">("requirements");
  const safeSlug =
    repoName
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "repo";
  const imageTag = `${safeSlug}-test:local`;
  const isPython = testFilePath.toLowerCase().endsWith(".py");
  const normalizedPath = testFilePath.replace(/\\/g, "/");
  const pkgSubdir =
    !isPython && normalizedPath.includes("/") ? normalizedPath.split("/")[0] : "";
  const safeRepoPath = repoPath.trim() || "<path-to-repo>";

  const dockerBuildCmd = isPython
    ? pyPackaging === "pyproject"
      ? `cd "${safeRepoPath}"\n@'\nFROM python:3.12-slim\nWORKDIR /deps\nCOPY pyproject.toml ./\nRUN pip install --no-cache-dir pytest && pip install --no-cache-dir .\n'@ | Set-Content -Encoding utf8 Dockerfile.bugrewind\ndocker build -f Dockerfile.bugrewind -t ${imageTag} .`
      : `cd "${safeRepoPath}"\n@'\nFROM python:3.12-slim\nWORKDIR /deps\nCOPY requirements*.txt ./\nRUN pip install --no-cache-dir pytest && pip install --no-cache-dir -r requirements.txt\n'@ | Set-Content -Encoding utf8 Dockerfile.bugrewind\ndocker build -f Dockerfile.bugrewind -t ${imageTag} .`
    : pkgSubdir
      ? `cd "${safeRepoPath}"\n@'\nFROM node:20-alpine\nWORKDIR /\nCOPY ${pkgSubdir}/package*.json ./\nRUN npm ci\n'@ | Set-Content -Encoding utf8 Dockerfile.bugrewind\ndocker build -f Dockerfile.bugrewind -t ${imageTag} .`
      : `cd "${safeRepoPath}"\n@'\nFROM node:20-alpine\nWORKDIR /\nCOPY package*.json ./\nRUN npm ci\n'@ | Set-Content -Encoding utf8 Dockerfile.bugrewind\ndocker build -f Dockerfile.bugrewind -t ${imageTag} .`;

  return (
    <div
      className="info-box"
      style={{ marginTop: "12px", marginBottom: "12px" }}
      data-testid="import-failure-guide"
    >
      <h4 className="detail-heading" style={{ marginBottom: "6px" }}>
        Why did this return IMPORT_FAILURE?
      </h4>
      <p className="field-hint" style={{ marginBottom: "10px" }}>
        BugRewind runs containers offline (<code>--network=none</code>) by design, so default images
        do not contain your repo&apos;s installed packages. Build a one-time local image with
        dependencies installed, then re-run the sweep.
      </p>
      {isPython && (
        <div className="btn-row" style={{ marginBottom: "10px" }} role="group" aria-label="Python packaging format">
          <button
            type="button"
            className={pyPackaging === "requirements" ? "btn btn-primary" : "btn"}
            style={{ height: "28px", fontSize: "12px" }}
            onClick={() => setPyPackaging("requirements")}
          >
            requirements.txt
          </button>
          <button
            type="button"
            className={pyPackaging === "pyproject" ? "btn btn-primary" : "btn"}
            style={{ height: "28px", fontSize: "12px" }}
            onClick={() => setPyPackaging("pyproject")}
          >
            pyproject.toml
          </button>
        </div>
      )}
      {outputExcerpt && outputExcerpt.trim() && (
        <div className="cli-block" style={{ marginBottom: "10px" }}>
          <div className="cli-block-head">
            <span className="cli-label">Missing dependency output (first IMPORT_FAILURE)</span>
          </div>
          <code className="cli-cmd">{outputExcerpt}</code>
        </div>
      )}
      <CopyCommand
        label={`Build local offline test image (${imageTag})`}
        command={dockerBuildCmd}
        hint={
          isPython
            ? pyPackaging === "pyproject"
              ? "Copies pyproject.toml and installs package dependencies with pytest (add COPY src/ ./src/ if your build requires source files)."
              : "Switch to pyproject.toml above if your Python project does not use requirements.txt."
            : pkgSubdir
              ? `Adjust ${pkgSubdir}/package*.json if your dependencies live at the repo root.`
              : "Adjust package*.json if your test imports packages from a subfolder (for example backend/)."
        }
      />
      <div className="btn-row" style={{ marginTop: "10px" }}>
        <button type="button" className="btn" onClick={() => onUseImage(imageTag)}>
          Use {imageTag} in Container image
        </button>
      </div>
    </div>
  );
}

export function App() {
  const [theme, setTheme] = useState<"light" | "dark">(getInitialTheme);
  const [route, setRoute] = useState<RouteState>(() => {
    const parsed = parseHashRoute(window.location.hash);
    return { ...parsed, idx: readHistoryIdx() };
  });
  const showLanding = route.landing;
  const activeTab = route.tab;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const BUNDLE_STORAGE_KEY = "bugrewind.activeBundle.v1";
  const SAVED_BUNDLES_KEY = "bugrewind.savedBundles.v1";

  const [bundle, setBundle] = useState<InvestigationBundle>(() => {
    try {
      const raw = window.localStorage.getItem(BUNDLE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as InvestigationBundle;
        if (parsed && parsed.repository_id && Array.isArray(parsed.defects)) {
          return parsed;
        }
      }
    } catch {
      // ignore corrupted storage
    }
    return SYNTHETIC_DEMO;
  });
  const [savedBundles, setSavedBundles] = useState<InvestigationBundle[]>(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_BUNDLES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as InvestigationBundle[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore corrupted storage
    }
    return [];
  });
  const [txCustomImage, setTxCustomImage] = useState<string>("");
  const [engineJobs, setEngineJobs] = useState<EngineJobRecord[]>([]);
  const [selectedJobLog, setSelectedJobLog] = useState<{ jobId: string; text: string } | null>(
    null
  );

  useEffect(() => {
    try {
      if (bundle.sourceKind === "synthetic_demo") {
        window.localStorage.removeItem(BUNDLE_STORAGE_KEY);
      } else {
        window.localStorage.setItem(BUNDLE_STORAGE_KEY, JSON.stringify(bundle));
        setSavedBundles((prev) => {
          const existing = prev.find((b) => b.repository_id === bundle.repository_id);
          if (existing === bundle) return prev;
          return [bundle, ...prev.filter((b) => b.repository_id !== bundle.repository_id)];
        });
      }
    } catch {
      // ignore storage quota errors
    }
  }, [bundle]);

  useEffect(() => {
    try {
      if (savedBundles.length === 0) {
        window.localStorage.removeItem(SAVED_BUNDLES_KEY);
      } else {
        window.localStorage.setItem(SAVED_BUNDLES_KEY, JSON.stringify(savedBundles));
      }
    } catch {
      // ignore storage quota errors
    }
  }, [savedBundles]);

  // Matrix filters & selection
  const [matrixQuery, setMatrixQuery] = useState("");
  const [matrixStatusFilter, setMatrixStatusFilter] = useState<"ALL" | CellStatus>("ALL");
  const [selectedCell, setSelectedCell] = useState<SelectedCell | null>(null);

  // Defect & lifecycle selection for master-detail panes
  const [selectedDefectId, setSelectedDefectId] = useState<string>(
    SYNTHETIC_DEMO.defects[0].defectId
  );
  const [selectedEventKey, setSelectedEventKey] = useState<string>(
    `${SYNTHETIC_DEMO.lifecycle[0].eventType}-${SYNTHETIC_DEMO.lifecycle[0].date ?? "unknown"}`
  );

  // Import error state
  const [importError, setImportError] = useState<string | null>(null);

  // Transplantation lab state (immutable preview + human approval gate)
  const [txTestId, setTxTestId] = useState<string>(SYNTHETIC_DEMO.defects[0].defectId);
  const [txTargetRev, setTxTargetRev] = useState<string>("v1.1");
  const [txCustomRev, setTxCustomRev] = useState<string>("");
  const [txCustomSweepRevs, setTxCustomSweepRevs] = useState<string>("");
  const [txSweepProgress, setTxSweepProgress] = useState<SweepProgressEvent | null>(null);
  const [txMode, setTxMode] = useState<"EXACT" | "MECHANICAL_ADAPTATION" | "ASSISTED_ADAPTATION">(
    "EXACT"
  );
  const [humanApproved, setHumanApproved] = useState<boolean>(false);
  const [txPlan, setTxPlan] = useState<ExperimentPlanResult | null>(null);
  const [txPlanError, setTxPlanError] = useState<string | null>(null);
  const [txPlanLoading, setTxPlanLoading] = useState<boolean>(false);
  const [txRunResult, setTxRunResult] = useState<ExperimentRunResult | null>(null);
  const [txRunError, setTxRunError] = useState<string | null>(null);
  const [txRunLoading, setTxRunLoading] = useState<boolean>(false);
  const [txSweepResult, setTxSweepResult] = useState<ExperimentSweepResult | null>(null);
  const [txSweepLoading, setTxSweepLoading] = useState<boolean>(false);

  // Connected local engine state (token strictly in memory, never persisted)
  const [engineUrl, setEngineUrl] = useState<string>("http://127.0.0.1:8765");
  const [engineToken, setEngineToken] = useState<string>("");
  const [engineCaps, setEngineCaps] = useState<EngineCapabilities | null>(null);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [scanPath, setScanPath] = useState<string>("");
  const [scanMaxCommits, setScanMaxCommits] = useState<number>(50);
  const [scanLoading, setScanLoading] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scannedRepo, setScannedRepo] = useState<RepositoryRecord | null>(null);
  const [scannedHistory, setScannedHistory] = useState<HistoryScanResult | null>(null);
  const [analyzingSha, setAnalyzingSha] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [commitAnalysis, setCommitAnalysis] = useState<CommitAnalysisResult | null>(null);
  const [commitAnalyses, setCommitAnalyses] = useState<Record<string, CommitAnalysisResult>>({});

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      window.localStorage.setItem("bugrewind-theme", theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setTheme((prev) => (prev === "light" ? "dark" : "light"));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    // Stamp current history entry with its index without adding duplicate entries
    // or hijacking the browser's Back button.
    const initial = parseHashRoute(window.location.hash);
    const initialIdx = readHistoryIdx();
    const canonicalHash = initial.landing ? "#/" : `#/${initial.tab}`;
    try {
      window.history.replaceState(
        { landing: initial.landing, tab: initial.tab, idx: initialIdx },
        "",
        canonicalHash
      );
    } catch {
      // ignore history errors in restricted contexts
    }

    const syncFromLocation = (e: PopStateEvent) => {
      const parsed = parseHashRoute(window.location.hash);
      const state = e.state as { idx?: unknown } | null;
      const nextIdx =
        state && typeof state.idx === "number" && Number.isFinite(state.idx) && state.idx >= 0
          ? state.idx
          : 0;
      setRoute({ landing: parsed.landing, tab: parsed.tab, idx: nextIdx });
      setMobileMenuOpen(false);
    };

    window.addEventListener("popstate", syncFromLocation);
    return () => window.removeEventListener("popstate", syncFromLocation);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  const navigate = (tab: TabId) => {
    setMobileMenuOpen(false);
    if (!route.landing && route.tab === tab) {
      return;
    }
    const nextIdx = route.idx + 1;
    const nextHash = `#/${tab}`;
    try {
      window.history.pushState({ landing: false, tab, idx: nextIdx }, "", nextHash);
    } catch {
      // ignore history errors in restricted contexts
    }
    setRoute({ landing: false, tab, idx: nextIdx });
    scrollPageToTop();
  };

  const goHome = () => {
    setMobileMenuOpen(false);
    if (route.landing) {
      scrollPageToTop();
      return;
    }
    const nextIdx = route.idx + 1;
    try {
      window.history.pushState({ landing: true, tab: "overview", idx: nextIdx }, "", "#/");
    } catch {
      // ignore history errors in restricted contexts
    }
    setRoute({ landing: true, tab: "overview", idx: nextIdx });
    scrollPageToTop();
  };

  const goBack = () => {
    setMobileMenuOpen(false);
    if (route.idx > 0) {
      try {
        window.history.back();
        return;
      } catch {
        // fall through to goHome
      }
    }
    goHome();
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Partial<InvestigationBundle>;
      if (parsed.schema_version !== "1.0.0" || !parsed.investigation_id || !parsed.title) {
        throw new Error(
          "Invalid investigation bundle: requires schema_version 1.0.0, investigation_id, and title."
        );
      }
      const nextBundle: InvestigationBundle = {
        ...SYNTHETIC_DEMO,
        ...parsed,
        sourceKind: "imported",
      };
      setBundle(nextBundle);
      if (nextBundle.defects[0]) {
        setSelectedDefectId(nextBundle.defects[0].defectId);
        setTxTestId(nextBundle.defects[0].defectId);
      }
      setSelectedCell(null);
      navigate("matrix");
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Failed to import investigation JSON.");
    }
  };

  const handleConnectEngine = async () => {
    setEngineError(null);
    setEngineCaps(null);
    try {
      await fetchEngineHealth(engineUrl).catch(() => {});
      const caps = await fetchEngineCapabilities(engineUrl, engineToken);
      setEngineCaps(caps);
    } catch (err) {
      setEngineError(err instanceof Error ? err.message : "Failed to connect to local engine.");
    }
  };

  const handleScanLocalRepo = async () => {
    setScanError(null);
    setScannedRepo(null);
    setScannedHistory(null);
    setCommitAnalysis(null);
    setCommitAnalyses({});
    setAnalysisError(null);
    if (!scanPath.trim()) {
      setScanError("Enter a local folder path containing a .git directory.");
      return;
    }
    setScanLoading(true);
    try {
      const [repoRec, historyRes] = await Promise.all([
        inspectLocalRepository(engineUrl, engineToken, scanPath),
        scanLocalHistory(engineUrl, engineToken, scanPath, scanMaxCommits),
      ]);
      setScannedRepo(repoRec);
      setScannedHistory(historyRes);
      const realBundle = buildBundleFromRealScan(repoRec, historyRes, {});
      setBundle(realBundle);
      setSavedBundles((prev) => [
        realBundle,
        ...prev.filter((b) => b.repository_id !== realBundle.repository_id),
      ]);
      fetchEngineJobs(engineUrl, engineToken)
        .then(setEngineJobs)
        .catch(() => {});
      if (realBundle.defects[0]) {
        setSelectedDefectId(realBundle.defects[0].defectId);
        setTxTestId(realBundle.defects[0].defectId);
      }
      if (realBundle.repository.sampledRevisions[0]) {
        setTxTargetRev(realBundle.repository.sampledRevisions[0]);
      }
      setTxPlan(null);
      setTxPlanError(null);
      setHumanApproved(false);
      if (realBundle.lifecycle[0]) {
        setSelectedEventKey(
          `${realBundle.lifecycle[0].eventType}-${realBundle.lifecycle[0].date ?? "unknown"}`
        );
      }
      setSelectedCell(null);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : "Failed to scan local repository.");
    } finally {
      setScanLoading(false);
    }
  };

  const analysisPanelRef = useRef<HTMLDivElement | null>(null);

  const handleAnalyzeCommit = async (commitSha: string) => {
    setAnalysisError(null);
    setCommitAnalysis(null);
    setAnalyzingSha(commitSha);
    try {
      const result = await analyzeLocalCommit(engineUrl, engineToken, scanPath, commitSha);
      setCommitAnalysis(result);
      const nextAnalyses = { ...commitAnalyses, [result.commit_sha]: result };
      setCommitAnalyses(nextAnalyses);
      if (scannedRepo && scannedHistory) {
        setBundle(buildBundleFromRealScan(scannedRepo, scannedHistory, nextAnalyses));
      }
      setTimeout(() => {
        analysisPanelRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }, 0);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : "Failed to analyze commit.");
      setTimeout(() => {
        analysisPanelRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }, 0);
    } finally {
      setAnalyzingSha(null);
    }
  };

  const txDefect = bundle.defects.find((d) => d.defectId === txTestId) ?? bundle.defects[0];
  const isKnownScannedRev = Boolean(
    scannedHistory?.revisions.some((r) => r.sha.slice(0, 8) === txTargetRev)
  );
  const dropdownTxTargetRev =
    bundle.repository.sampledRevisions.includes(txTargetRev) || isKnownScannedRev
      ? txTargetRev
      : (bundle.repository.sampledRevisions[0] ?? txTargetRev);
  const activeTxTargetRev = txCustomRev.trim() || dropdownTxTargetRev;

  const handleCreateExperimentPlan = async () => {
    if (!txDefect || !humanApproved) return;
    setTxPlanError(null);
    setTxPlan(null);
    setTxPlanLoading(true);
    try {
      if (engineCaps) {
        const result = await createExperimentPlan(engineUrl, engineToken, {
          repository_id: bundle.repository_id,
          defect_id: txDefect.defectId,
          test_label: txDefect.regressionTest,
          target_revision: activeTxTargetRev,
          adaptation_mode: txMode,
          human_approved: true,
        });
        setTxPlan(result);
      } else {
        const canonicalSpec = {
          repository_id: bundle.repository_id,
          defect_id: txDefect.defectId,
          test_label: txDefect.regressionTest,
          target_revision: activeTxTargetRev,
          adaptation_mode: txMode,
          network_policy: "none",
          root_filesystem: "read-only",
          container_user: "65534:65534",
          human_approved: true,
        };
        const raw = JSON.stringify(canonicalSpec);
        let digest = "";
        if (globalThis.crypto?.subtle) {
          const buf = await globalThis.crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(raw)
          );
          digest = Array.from(new Uint8Array(buf))
            .map((b) => b.toString(16).padStart(2, "0"))
            .join("");
        } else {
          // Deterministic fallback digest for environments without WebCrypto
          let h = 2166136261;
          for (let i = 0; i < raw.length; i += 1) {
            h ^= raw.charCodeAt(i);
            h = Math.imul(h, 16777619);
          }
          digest = (h >>> 0).toString(16).padStart(8, "0").repeat(8);
        }
        setTxPlan({
          status: "STATIC_PREVIEW_PLAN",
          plan_digest: digest,
          isolation_runtime: null,
          isolation_ready: false,
          spec: canonicalSpec,
          command_preview: [
            "docker",
            "run",
            "--rm",
            "--user",
            "65534:65534",
            "--cap-drop=ALL",
            "--security-opt=no-new-privileges",
            "--network=none",
            "--read-only",
            "--tmpfs",
            "/tmp:rw,noexec,nosuid,size=64m",
            "--cpus=1.0",
            "--memory=512m",
            "--pids-limit=128",
            "-v",
            "/workspace-export:/workspace:ro",
            "-w",
            "/workspace",
            "python:3.12-slim",
            "pytest",
            "-q",
          ],
          epistemic_note:
            "Static preview only. Connect the local Python engine to verify the plan server-side and run inside an isolated container. No test was executed and no outcome was fabricated.",
        });
      }
    } catch (err) {
      setTxPlanError(err instanceof Error ? err.message : "Failed to create experiment plan.");
    } finally {
      setTxPlanLoading(false);
    }
  };

  const mapOutcomeToCellStatus = (outcome: string): CellStatus => {
    switch (outcome) {
      case "PASS":
        return "PASS";
      case "ASSERTION_FAILURE":
        return "MATCHING_REGRESSION_FAILURE";
      case "MISSING_API":
      case "IMPORT_FAILURE":
      case "COLLECTION_FAILURE":
      case "FIXTURE_FAILURE":
      case "FRAMEWORK_FAILURE":
        return "INCOMPATIBLE";
      case "INFRASTRUCTURE_FAILURE":
      case "TIMEOUT":
        return "INFRASTRUCTURE_FAILURE";
      default:
        return "UNKNOWN";
    }
  };

  const txTestFilePath =
    txDefect?.regressionTest && txDefect.regressionTest.includes("::")
      ? txDefect.regressionTest.split("::")[0]
      : null;

  const handleRunExperiment = async () => {
    if (!txDefect || !humanApproved || !engineCaps?.isolation_ready || !txTestFilePath) return;
    setTxRunError(null);
    setTxRunResult(null);
    setTxRunLoading(true);
    try {
      const result = await runTransplantedExperiment(engineUrl, engineToken, {
        path: scanPath,
        repository_id: bundle.repository_id,
        defect_id: txDefect.defectId,
        test_file_path: txTestFilePath,
        source_revision: txDefect.issueRef,
        target_revision: activeTxTargetRev,
        adaptation_mode: txMode,
        container_image: txCustomImage.trim() || undefined,
        human_approved: true,
      });
      setTxRunResult(result);
      fetchEngineJobs(engineUrl, engineToken)
        .then(setEngineJobs)
        .catch(() => {});

      // Update the real Detectability Matrix cell for this defect & target revision
      const nextStatus = mapOutcomeToCellStatus(result.outcome);
      setBundle((prev) => ({
        ...prev,
        matrix: prev.matrix.map((row) =>
          row.defectId === txDefect.defectId
            ? {
                ...row,
                cells: {
                  ...row.cells,
                  [activeTxTargetRev]: {
                    status: nextStatus,
                    evidenceId: result.plan_id,
                    note: `Executed in ${result.runtime} (${result.container_image}): ${result.outcome} (exit ${result.exit_code ?? "timeout"}). Digest ${result.raw_output_digest.slice(0, 12)}.`,
                  },
                },
              }
            : row
        ),
      }));
    } catch (err) {
      setTxRunError(err instanceof Error ? err.message : "Failed to run container experiment.");
    } finally {
      setTxRunLoading(false);
    }
  };

  const parsedCustomSweepRevs = txCustomSweepRevs
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 15);
  const sweepTargetRevs =
    parsedCustomSweepRevs.length > 0
      ? parsedCustomSweepRevs
      : bundle.repository.sampledRevisions;

  const handleSweepExperiment = async () => {
    if (!txDefect || !humanApproved || !engineCaps?.isolation_ready || !txTestFilePath) return;
    setTxRunError(null);
    setTxSweepResult(null);
    setTxRunResult(null);
    setTxSweepProgress(null);
    setTxSweepLoading(true);
    try {
      const sweep = await sweepTransplantedExperimentStream(
        engineUrl,
        engineToken,
        {
          path: scanPath,
          repository_id: bundle.repository_id,
          defect_id: txDefect.defectId,
          test_file_path: txTestFilePath,
          source_revision: txDefect.issueRef,
          target_revisions: sweepTargetRevs,
          adaptation_mode: txMode,
          container_image: txCustomImage.trim() || undefined,
          human_approved: true,
        },
        (evt) => setTxSweepProgress(evt)
      );
      setTxSweepResult(sweep);
      fetchEngineJobs(engineUrl, engineToken)
        .then(setEngineJobs)
        .catch(() => {});

      setBundle((prev) => {
        const nextMatrix = prev.matrix.map((row) => {
          if (row.defectId !== txDefect.defectId) return row;
          const nextCells = { ...row.cells };
          for (const item of sweep.results) {
            nextCells[item.target_revision] = {
              status: mapOutcomeToCellStatus(item.outcome),
              evidenceId: item.plan_id,
              note: `Sweep (${item.runtime} / ${item.container_image}): ${item.outcome} (exit ${item.exit_code ?? "timeout"}). Digest ${item.raw_output_digest.slice(0, 12)}.`,
            };
          }
          return { ...row, cells: nextCells };
        });

        const nextDefects = prev.defects.map((d) =>
          d.defectId === txDefect.defectId
            ? {
                ...d,
                earliestObservedRev: sweep.earliest_failing_revision,
                opportunityDays: sweep.observed_span_days,
              }
            : d
        );

        const nextLifecycle = sweep.earliest_failing_revision
          ? [
              ...prev.lifecycle.filter(
                (ev) =>
                  !(
                    ev.eventType === "OBSERVED_DETECTABILITY" &&
                    ev.label.includes(txDefect.issueRef)
                  )
              ),
              {
                eventType: "OBSERVED_DETECTABILITY",
                date: sweep.earliest_failing_date
                  ? sweep.earliest_failing_date.slice(0, 10)
                  : null,
                label: `Earliest failing revision ${sweep.earliest_failing_revision} for ${txDefect.issueRef} (${sweep.observed_span_days ?? "unknown"} day span to fix)`,
                epistemicCategory: "EXPERIMENTAL_FINDING" as const,
              },
            ]
          : prev.lifecycle;

        return {
          ...prev,
          matrix: nextMatrix,
          defects: nextDefects,
          lifecycle: nextLifecycle,
        };
      });
    } catch (err) {
      setTxRunError(err instanceof Error ? err.message : "Failed to sweep revisions.");
    } finally {
      setTxSweepLoading(false);
    }
  };
  const inspectedDefect: DefectSummary | undefined =
    bundle.defects.find((d) => d.defectId === selectedDefectId) ?? bundle.defects[0];
  const inspectedEvent: LifecycleItem | undefined =
    bundle.lifecycle.find(
      (ev) => `${ev.eventType}-${ev.date ?? "unknown"}` === selectedEventKey
    ) ?? bundle.lifecycle[0];

  const filteredMatrix = bundle.matrix.filter((row) => {
    const matchesQuery =
      !matrixQuery.trim() ||
      row.label.toLowerCase().includes(matrixQuery.trim().toLowerCase()) ||
      row.defectId.toLowerCase().includes(matrixQuery.trim().toLowerCase());
    if (!matchesQuery) return false;
    if (matrixStatusFilter === "ALL") return true;
    return bundle.repository.sampledRevisions.some((rev) => {
      const status = row.cells[rev]?.status ?? "UNTESTED";
      return status === matrixStatusFilter;
    });
  });

  const observedCount = bundle.matrix.reduce((acc, row) => {
    return (
      acc +
      bundle.repository.sampledRevisions.filter((rev) => {
        const s = row.cells[rev]?.status ?? "UNTESTED";
        return s !== "UNTESTED" && s !== "UNKNOWN";
      }).length
    );
  }, 0);
  const totalCells = bundle.matrix.length * bundle.repository.sampledRevisions.length;

  return (
    <div>
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M2 4h12M2 8h12M2 12h12" strokeLinecap="round" />
            </svg>
          </button>
          <button type="button" className="brand-btn" onClick={goHome}>
            <BrandIcon size={18} />
            <span>BugRewind</span>
          </button>
          {!showLanding && (
            <>
              <span className="topbar-sep" aria-hidden="true">/</span>
              <span className="topbar-breadcrumb">{bundle.repository.name}</span>
            </>
          )}
        </div>

        <div className="topbar-right">
          {!showLanding && (
            <button
              type="button"
              className="topbar-link"
              onClick={goBack}
              aria-label="Go back"
            >
              <span>← Back</span>
            </button>
          )}
          {!showLanding && (
            <span className="topbar-status" data-testid="mode-badge">
              {scannedRepo
                ? `Connected · ${scannedRepo.name} (${scannedHistory?.revisions.length ?? 0}${scannedHistory?.truncated ? "+" : ""} commits)`
                : engineCaps
                  ? `Connected · Engine v${engineCaps.version}`
                  : bundle.sourceKind === "synthetic_demo"
                    ? "Static mode"
                    : "Static mode · Imported bundle"}
            </span>
          )}
          <button
            type="button"
            className="topbar-link topbar-desktop-link"
            aria-current={!showLanding && activeTab === "docs" ? "page" : undefined}
            onClick={() => navigate("docs")}
          >
            <BookIcon size={15} />
            <span>Docs</span>
          </button>
          <button
            type="button"
            className="topbar-link topbar-desktop-link"
            aria-current={!showLanding && activeTab === "product" ? "page" : undefined}
            onClick={() => navigate("product")}
          >
            <span>About</span>
          </button>
          <button
            type="button"
            className="topbar-link topbar-desktop-link"
            aria-current={!showLanding && activeTab === "contact" ? "page" : undefined}
            onClick={() => navigate("contact")}
          >
            <span>Contact us</span>
          </button>
          {showLanding && (
            <button
              type="button"
              className="btn btn-primary topbar-cta"
              onClick={() => navigate("overview")}
            >
              Open workspace
            </button>
          )}
          <button
            type="button"
            className="theme-btn"
            title="Toggle theme (Ctrl+B)"
            onClick={toggleTheme}
          >
            {theme === "light" ? "Dark" : "Light"}
          </button>
          <a
            href="https://github.com/adityadivine/BugRewind"
            target="_blank"
            rel="noopener noreferrer"
            className="github-cat-link"
            aria-label="BugRewind repository on GitHub"
          >
            <img
              src={`${import.meta.env.BASE_URL}github-light.gif`}
              alt=""
              className="hero-mark-light"
              width={28}
              height={28}
            />
            <img
              src={`${import.meta.env.BASE_URL}github-dark.gif`}
              alt=""
              className="hero-mark-dark"
              width={28}
              height={28}
            />
          </a>
          <CrawlingBug />
        </div>
      </header>

      {showLanding && mobileMenuOpen && (
        <nav className="mobile-landing-menu" aria-label="Mobile navigation">
          <button type="button" className="mobile-landing-link" onClick={() => navigate("overview")}>
            Open workspace
          </button>
          <button type="button" className="mobile-landing-link" onClick={() => navigate("docs")}>
            Docs
          </button>
          <button type="button" className="mobile-landing-link" onClick={() => navigate("product")}>
            About
          </button>
          <button type="button" className="mobile-landing-link" onClick={() => navigate("contact")}>
            Contact us
          </button>
          <a
            href="https://github.com/adityadivine/BugRewind"
            target="_blank"
            rel="noopener noreferrer"
            className="mobile-landing-link"
          >
            GitHub
          </a>
        </nav>
      )}

      {showLanding ? (
        <div className="landing-shell">
          <LandingPage
            onOpenWorkspace={() => navigate("overview")}
            onOpenDocs={() => navigate("docs")}
            onInspectCell={(cell) => {
              setSelectedCell(cell);
              navigate("matrix");
            }}
          />
          <footer className="workspace-footer">
            <span>BugRewind · MIT License · Aditya Raj</span>
            <nav className="workspace-footer-links" aria-label="Author and repository links">
              <a
                href="https://www.linkedin.com/in/adityadivine/"
                target="_blank"
                rel="noopener noreferrer"
              >
                LinkedIn
              </a>
              <a
                href="https://github.com/adityadivine"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub
              </a>
              <a href="mailto:aditya.swe.work@gmail.com">
                Email
              </a>
            </nav>
          </footer>
        </div>
      ) : (
      <div className="app-shell">
        <aside
          className={`sidebar${mobileMenuOpen ? " sidebar-open" : ""}`}
          aria-label="Workspace navigation"
        >
          {NAV_GROUPS.map(([group, items]) => (
            <div key={group} className="nav-group" role="tablist" aria-label={group}>
              <div className="nav-group-label">{group}</div>
              {items.map(([id, label, icon]) => (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={activeTab === id}
                  className="nav-tab"
                  onClick={() => navigate(id)}
                >
                  {icon}
                  <span>{label}</span>
                </button>
              ))}
            </div>
          ))}
        </aside>

        <main key={activeTab} className="workspace-main">
          {activeTab === "overview" && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">Observatory</h1>
                  <p className="page-subtitle">
                    {bundle.title} · {bundle.repository.historyScope}
                  </p>
                </div>
                <span className="page-context">
                  {bundle.sourceKind === "synthetic_demo"
                    ? "Synthetic dataset (illustrative only)"
                    : "Imported investigation artifact"}
                </span>
              </div>

              <div className="command-bar" role="toolbar" aria-label="Observatory actions">
                <div className="command-bar-left">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => navigate("matrix")}
                  >
                    Open detectability matrix
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => navigate("transplant")}
                  >
                    Transplantation lab
                  </button>
                  <button
                    type="button"
                    className="btn btn-subtle"
                    onClick={() => navigate("library")}
                  >
                    Export report
                  </button>
                </div>
                <div className="command-bar-right">
                  <button
                    type="button"
                    className="btn btn-subtle"
                    onClick={() => navigate("settings")}
                  >
                    Engine settings
                  </button>
                </div>
              </div>

              <div className="workspace-body">
                <section className="walkthrough-bar" aria-label="4-step walkthrough">
                  <button
                    type="button"
                    className="walkthrough-step"
                    onClick={() => {
                      const row = bundle.matrix[0];
                      const cell = row?.cells["v1.1"];
                      if (row && cell) {
                        setSelectedCell({
                          testId: row.testId,
                          testLabel: row.label,
                          defectId: row.defectId,
                          rev: "v1.1",
                          status: cell.status,
                          evidenceId: cell.evidenceId,
                          note: cell.note,
                        });
                      }
                      navigate("matrix");
                    }}
                  >
                    <span className="walkthrough-num">1</span>
                    <span>
                      <strong>Inspect a bug</strong>
                      <small>Open matrix &amp; evidence</small>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="walkthrough-step"
                    onClick={() => navigate("lifecycle")}
                  >
                    <span className="walkthrough-num">2</span>
                    <span>
                      <strong>Check timeline</strong>
                      <small>Intro vs report vs fix</small>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="walkthrough-step"
                    onClick={() => navigate("ai")}
                  >
                    <span className="walkthrough-num">3</span>
                    <span>
                      <strong>Try cutoff search</strong>
                      <small>Blocks future evidence</small>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="walkthrough-step"
                    onClick={() => navigate("docs")}
                  >
                    <span className="walkthrough-num">4</span>
                    <span>
                      <strong>Run on your repo</strong>
                      <small>Local CLI quickstart</small>
                    </span>
                  </button>
                </section>

                <dl className="summary-strip" aria-label="Investigation context summary">
                  <div className="summary-item">
                    <dt>Repository</dt>
                    <dd>{bundle.repository.name}</dd>
                  </div>
                  <div className="summary-item">
                    <dt>Stack</dt>
                    <dd>
                      {bundle.repository.language} / {bundle.repository.framework}
                    </dd>
                  </div>
                  <div className="summary-item">
                    <dt>Sampled revisions</dt>
                    <dd>{bundle.repository.sampledRevisions.length}</dd>
                  </div>
                  <div className="summary-item">
                    <dt>Observed cells</dt>
                    <dd>
                      {observedCount} / {totalCells}
                    </dd>
                  </div>
                  <div className="summary-item">
                    <dt>Candidate defects</dt>
                    <dd>{bundle.defects.length}</dd>
                  </div>
                  <div className="summary-item">
                    <dt>Engine state</dt>
                    <dd>{engineCaps ? "Connected" : "Static mode"}</dd>
                  </div>
                </dl>

                <section className="section" aria-labelledby="landscape-heading">
                  <div className="section-header">
                    <h2 id="landscape-heading" className="section-title">
                      Historical defect landscape
                    </h2>
                    <span className="section-meta">
                      Select any observation to open it in the Evidence Inspector
                    </span>
                  </div>
                  <div className="data-grid-wrap">
                    <table className="data-grid">
                      <thead>
                        <tr>
                          <th>Regression test</th>
                          {bundle.repository.sampledRevisions.map((rev) => (
                            <th key={rev}>{rev}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {bundle.matrix.map((row) => (
                          <tr key={row.testId}>
                            <td>
                              <strong>{row.label}</strong>
                            </td>
                            {bundle.repository.sampledRevisions.map((rev) => {
                              const cell = row.cells[rev] ?? {
                                status: "UNTESTED" as CellStatus,
                                note: "Not executed (never interpolated).",
                              };
                              return (
                                <td key={rev} className="matrix-cell-td">
                                  <button
                                    type="button"
                                    className="matrix-cell-btn"
                                    aria-label={`${row.label} at ${rev}: ${STATUS_META[cell.status].label}`}
                                    onClick={() => {
                                      setSelectedCell({
                                        testId: row.testId,
                                        testLabel: row.label,
                                        defectId: row.defectId,
                                        rev,
                                        status: cell.status,
                                        evidenceId: cell.evidenceId,
                                        note: cell.note,
                                      });
                                      navigate("matrix");
                                    }}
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
                    <div className="legend-strip" aria-label="Status legend">
                      <StatusIndicator status="PASS" />
                      <StatusIndicator status="MATCHING_REGRESSION_FAILURE" />
                      <StatusIndicator status="INCOMPATIBLE" />
                      <StatusIndicator status="UNTESTED" />
                      <StatusIndicator status="UNKNOWN" />
                    </div>
                  </div>
                </section>

                <section className="section" aria-labelledby="defects-summary-heading">
                  <div className="section-header">
                    <h2 id="defects-summary-heading" className="section-title">
                      Defects under investigation
                    </h2>
                    <span className="section-meta">
                      Retrospective detectability does not establish historical foreseeability
                    </span>
                  </div>
                  <div className="data-grid-wrap">
                    <table className="data-grid">
                      <thead>
                        <tr>
                          <th>Issue</th>
                          <th>Title</th>
                          <th>Fix association</th>
                          <th>Earliest observed</th>
                          <th>Opportunity window</th>
                          <th>Discovery date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bundle.defects.map((d) => (
                          <tr
                            key={d.defectId}
                            className="row-click"
                            onClick={() => {
                              setSelectedDefectId(d.defectId);
                              navigate("defects");
                            }}
                          >
                            <td>
                              <code>{d.issueRef}</code>
                            </td>
                            <td>{d.title}</td>
                            <td>
                              <span className="epistemic-tag">{d.fixClass}</span>
                            </td>
                            <td>
                              <code>{d.earliestObservedRev ?? "Unknown"}</code>
                            </td>
                            <td>
                              {d.opportunityDays !== null ? `${d.opportunityDays} days` : "Unknown"}
                            </td>
                            <td>{d.discoveryDate ?? "Unknown"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            </>
          )}

          {activeTab === "defects" && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">Defects and tests</h1>
                  <p className="page-subtitle">
                    Review defect records, repair associations, regression test bindings, and
                    epistemic classifications.
                  </p>
                </div>
                <span className="page-context">{bundle.defects.length} records</span>
              </div>

              <div className="workspace-body-flush">
                <div className="split-panel">
                  <div className="split-main">
                    <div className="data-grid-wrap">
                      <table className="data-grid">
                        <thead>
                          <tr>
                            <th>Issue</th>
                            <th>Title</th>
                            <th>Fix classification</th>
                            <th>Framework</th>
                            <th>Discovery date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bundle.defects.map((d) => (
                            <tr
                              key={d.defectId}
                              className={`row-click${inspectedDefect?.defectId === d.defectId ? " row-selected" : ""}`}
                              onClick={() => setSelectedDefectId(d.defectId)}
                            >
                              <td>
                                <code>{d.issueRef}</code>
                              </td>
                              <td>{d.title}</td>
                              <td>
                                <span className="epistemic-tag">{d.fixClass}</span>
                              </td>
                              <td>{d.framework}</td>
                              <td>{d.discoveryDate ?? "UNKNOWN"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <aside className="split-detail" aria-label="Defect details">
                    {inspectedDefect ? (
                      <div key={inspectedDefect.defectId}>
                        <h2 className="detail-heading">
                          {inspectedDefect.issueRef}: {inspectedDefect.title}
                        </h2>
                        <p className="detail-sub">Defect ID: {inspectedDefect.defectId}</p>
                        <dl className="detail-list">
                          <div>
                            <dt>Regression test</dt>
                            <dd>
                              <code>{inspectedDefect.regressionTest}</code>
                            </dd>
                          </div>
                          <div>
                            <dt>Fix association</dt>
                            <dd>
                              <span className="epistemic-tag">{inspectedDefect.fixClass}</span>
                            </dd>
                          </div>
                          <div>
                            <dt>Epistemic category</dt>
                            <dd>
                              <span className="epistemic-tag">
                                {inspectedDefect.epistemicCategory}
                              </span>
                            </dd>
                          </div>
                          <div>
                            <dt>Earliest observed revision</dt>
                            <dd>
                              <code>{inspectedDefect.earliestObservedRev ?? "UNKNOWN"}</code>
                              {!inspectedDefect.earliestObservedRev && (() => {
                                const reason = explainUnknownDefect(
                                  inspectedDefect.defectId,
                                  bundle.matrix
                                );
                                return reason ? (
                                  <p
                                    className="field-hint"
                                    style={{ margin: "4px 0 0" }}
                                    data-testid="defect-unknown-reason"
                                  >
                                    {reason.message}
                                  </p>
                                ) : null;
                              })()}
                            </dd>
                          </div>
                          <div>
                            <dt>Reported date</dt>
                            <dd>
                              {inspectedDefect.reportDate
                                ? inspectedDefect.reportDate.slice(0, 10)
                                : "UNKNOWN"}
                            </dd>
                          </div>
                          <div>
                            <dt>Repair date</dt>
                            <dd>
                              {inspectedDefect.repairDate
                                ? inspectedDefect.repairDate.slice(0, 10)
                                : "UNKNOWN"}
                            </dd>
                          </div>
                          <div>
                            <dt>Actual discovery date</dt>
                            <dd>{inspectedDefect.discoveryDate ?? "UNKNOWN (not fabricated)"}</dd>
                          </div>
                        </dl>
                        <div className="btn-row" style={{ marginTop: "16px" }}>
                          <button
                            type="button"
                            className="btn"
                            onClick={() => {
                              setTxTestId(inspectedDefect.defectId);
                              setHumanApproved(false);
                              navigate("transplant");
                            }}
                          >
                            Open in transplantation lab
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="empty-detail">Select a defect row to inspect its evidence.</p>
                    )}
                  </aside>
                </div>
              </div>
            </>
          )}

          {activeTab === "matrix" && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">Detectability matrix</h1>
                  <p className="page-subtitle">
                    {bundle.sourceKind === "synthetic_demo"
                      ? "Synthetic preview only. Select any cell to inspect its evidence record. Untested cells are never interpolated."
                      : `Columns show ${bundle.repository.sampledRevisions.length} evenly spaced commits (oldest to newest) across your scanned history. Untested cells remain explicitly marked Untested.`}
                  </p>
                </div>
                <span className="page-context">
                  {observedCount} observed of {totalCells} cells
                </span>
              </div>

              {observedCount < totalCells && (
                <div className="info-box untested-guide" data-testid="untested-cells-guide">
                  <div>
                    <h2 className="detail-heading" style={{ marginBottom: "4px" }}>
                      {totalCells - observedCount === 1
                        ? "Why is 1 cell marked Untested?"
                        : `Why are ${totalCells - observedCount} cells marked Untested?`}
                    </h2>
                    <p className="field-hint" style={{ margin: "0 0 8px" }}>
                      Cells stay <strong>Untested</strong> until you actually run that fix&apos;s
                      regression test in isolated Docker. BugRewind never guesses or interpolates
                      untested results.
                    </p>
                    <ol className="untested-guide-steps">
                      <li>
                        In <strong>Engine and settings</strong>, click <strong>Analyze bug</strong>{" "}
                        on a fix commit to discover its test file.
                      </li>
                      <li>
                        In <strong>Transplantation lab</strong>, select that test, check the human
                        approval box, and run <strong>Sweep all revisions in Docker</strong>.
                      </li>
                      <li>
                        Return here to inspect each cell. A row showing <strong>Passed</strong> on
                        every tested commit means those sampled revisions were already fixed; sample
                        older commits before the fix to see where the bug first fails.
                      </li>
                    </ol>
                  </div>
                  <div className="btn-row" style={{ marginTop: "10px" }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => navigate("transplant")}
                    >
                      Open Transplantation lab
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => navigate("settings")}
                    >
                      Open Engine and settings
                    </button>
                  </div>
                </div>
              )}

              <div className="command-bar" role="toolbar" aria-label="Matrix filters">
                <div className="command-bar-left">
                  <input
                    type="search"
                    aria-label="Filter tests"
                    placeholder="Filter tests..."
                    value={matrixQuery}
                    onChange={(e) => setMatrixQuery(e.target.value)}
                    style={{ width: "210px" }}
                  />
                  <select
                    aria-label="Filter by outcome"
                    value={matrixStatusFilter}
                    onChange={(e) => setMatrixStatusFilter(e.target.value as "ALL" | CellStatus)}
                  >
                    <option value="ALL">All outcomes</option>
                    {ALL_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_META[s].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="command-bar-right">
                  {(matrixQuery || matrixStatusFilter !== "ALL") && (
                    <button
                      type="button"
                      className="btn btn-subtle"
                      onClick={() => {
                        setMatrixQuery("");
                        setMatrixStatusFilter("ALL");
                      }}
                    >
                      Clear filters
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn"
                    onClick={() =>
                      downloadText(
                        `${bundle.investigation_id}.csv`,
                        exportDetectabilityCsv(bundle),
                        "text/csv"
                      )
                    }
                  >
                    Export CSV
                  </button>
                </div>
              </div>

              <div className="workspace-body-flush">
                <div className="split-panel">
                  <div className="split-main">
                    <div className="data-grid-wrap">
                      <table className="data-grid">
                        <thead>
                          <tr>
                            <th>Regression test</th>
                            {bundle.repository.sampledRevisions.map((rev) => (
                              <th key={rev}>{rev}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {filteredMatrix.length === 0 ? (
                            <tr>
                              <td
                                colSpan={bundle.repository.sampledRevisions.length + 1}
                                style={{ color: "var(--text-secondary)", padding: "20px 12px" }}
                              >
                                No tests match the current filter.
                              </td>
                            </tr>
                          ) : (
                            filteredMatrix.map((row) => (
                              <tr key={row.testId}>
                                <td>
                                  <strong>{row.label}</strong>
                                </td>
                                {bundle.repository.sampledRevisions.map((rev) => {
                                  const cell = row.cells[rev] ?? {
                                    status: "UNTESTED" as CellStatus,
                                    note: "Not executed (never interpolated).",
                                  };
                                  const isSelected =
                                    selectedCell?.testId === row.testId &&
                                    selectedCell?.rev === rev;
                                  return (
                                    <td key={rev} className="matrix-cell-td">
                                      <button
                                        type="button"
                                        className="matrix-cell-btn"
                                        aria-pressed={isSelected}
                                        aria-label={`${row.label} at ${rev}: ${STATUS_META[cell.status].label}`}
                                        onClick={() =>
                                          setSelectedCell({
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
                            ))
                          )}
                        </tbody>
                      </table>
                      <div className="legend-strip" aria-label="Matrix outcome legend">
                        <StatusIndicator status="PASS" />
                        <StatusIndicator status="MATCHING_REGRESSION_FAILURE" />
                        <StatusIndicator status="OTHER_ASSERTION_FAILURE" />
                        <StatusIndicator status="INCOMPATIBLE" />
                        <StatusIndicator status="INFRASTRUCTURE_FAILURE" />
                        <StatusIndicator status="UNTESTED" />
                        <StatusIndicator status="UNKNOWN" />
                      </div>
                    </div>
                  </div>

                  <aside
                    className="split-detail"
                    aria-label="Evidence inspector"
                    data-testid="evidence-drawer"
                  >
                    <h2 className="detail-heading">Evidence inspector</h2>
                    {selectedCell ? (
                      <div key={`${selectedCell.testId}-${selectedCell.rev}`}>
                        <p className="detail-sub">
                          {selectedCell.testLabel} · revision <code>{selectedCell.rev}</code>
                        </p>
                        <dl className="detail-list">
                          <div>
                            <dt>Observed outcome</dt>
                            <dd>
                              <StatusIndicator status={selectedCell.status} />
                            </dd>
                          </div>
                          <div>
                            <dt>Evidence record ID</dt>
                            <dd>
                              {selectedCell.evidenceId ? (
                                <code>{selectedCell.evidenceId}</code>
                              ) : (
                                "None (not executed)"
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt>Analysis note</dt>
                            <dd>{selectedCell.note}</dd>
                          </div>
                          <div>
                            <dt>Associated defect</dt>
                            <dd>
                              <code>{selectedCell.defectId}</code>
                            </dd>
                          </div>
                          <div>
                            <dt>Scientific constraint</dt>
                            <dd>
                              Retrospective execution observes behaviour in an earlier revision; it
                              does not establish that the test was foreseeable at that date.
                            </dd>
                          </div>
                        </dl>
                      </div>
                    ) : (
                      <p className="empty-detail">
                        Select any observation cell in the matrix to inspect its evidence record,
                        outcome classification, and scientific caveats.
                      </p>
                    )}
                  </aside>
                </div>
              </div>
            </>
          )}

          {activeTab === "lifecycle" && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">Lifecycle timeline</h1>
                  <p className="page-subtitle">
                    Chronological sequence distinguishing candidate introduction, observed
                    detectability, unknown discovery, reporting, repair, and regression test
                    introduction.
                  </p>
                </div>
              </div>

              <div className="workspace-body-flush">
                <div className="split-panel">
                  <div className="split-main">
                    <div
                      className="info-box"
                      style={{ marginBottom: "14px", background: "var(--workspace-bg)" }}
                      data-testid="lifecycle-guide"
                    >
                      <h2 className="detail-heading" style={{ marginBottom: "4px" }}>
                        How to read this timeline
                      </h2>
                      <ul className="untested-guide-steps" style={{ marginBottom: "10px" }}>
                        <li>
                          <strong>CANDIDATE_FIX_COMMIT:</strong> a commit whose message says{" "}
                          <code>fix: ...</code> (our best clue for when the bug was fixed).
                        </li>
                        <li>
                          <strong>CANDIDATE_INTRODUCTION:</strong> an older commit that touched the
                          same code lines (a clue, not proof, added when you click{" "}
                          <strong>Analyze bug</strong>).
                        </li>
                        <li>
                          <strong>DISCOVERY (UNKNOWN):</strong> Git never saves the day a person
                          first spotted a bug, so we show <code>UNKNOWN</code> instead of guessing.
                        </li>
                      </ul>
                      <div className="btn-row">
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => navigate("transplant")}
                        >
                          Open Transplantation lab
                        </button>
                        <button
                          type="button"
                          className="btn"
                          onClick={() => navigate("settings")}
                        >
                          Open Engine and settings
                        </button>
                      </div>
                    </div>
                    <div className="data-grid-wrap">
                      <table className="data-grid">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Event type</th>
                            <th>Description</th>
                            <th>Epistemic category</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bundle.lifecycle.map((ev) => {
                            const key = `${ev.eventType}-${ev.date ?? "unknown"}`;
                            return (
                              <tr
                                key={key}
                                className={`row-click${selectedEventKey === key ? " row-selected" : ""}`}
                                onClick={() => setSelectedEventKey(key)}
                              >
                                <td>
                                  <strong>{ev.date ?? "UNKNOWN DATE"}</strong>
                                </td>
                                <td>
                                  <code>{ev.eventType}</code>
                                </td>
                                <td>{ev.label}</td>
                                <td>
                                  <span className="epistemic-tag">{ev.epistemicCategory}</span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <aside className="split-detail" aria-label="Lifecycle event details">
                    <h2 className="detail-heading">Event details</h2>
                    {inspectedEvent ? (
                      <dl className="detail-list" style={{ marginTop: "10px" }}>
                        <div>
                          <dt>Event type</dt>
                          <dd>
                            <code>{inspectedEvent.eventType}</code>
                          </dd>
                        </div>
                        <div>
                          <dt>Recorded date</dt>
                          <dd>{inspectedEvent.date ?? "UNKNOWN DATE (not fabricated)"}</dd>
                        </div>
                        <div>
                          <dt>Epistemic category</dt>
                          <dd>
                            <span className="epistemic-tag">
                              {inspectedEvent.epistemicCategory}
                            </span>
                          </dd>
                        </div>
                        <div>
                          <dt>Summary</dt>
                          <dd>{inspectedEvent.label}</dd>
                        </div>
                      </dl>
                    ) : (
                      <p className="empty-detail">Select an event to inspect details.</p>
                    )}
                  </aside>
                </div>
              </div>
            </>
          )}

          {activeTab === "debt" && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">Detection debt</h1>
                  <p className="page-subtitle">
                    See how long each bug remained observable in older revisions before it was
                    reported or repaired. Unknown discovery dates are never guessed or fabricated.
                  </p>
                </div>
              </div>
              <div className="workspace-body" style={{ maxWidth: "1080px" }}>
                {(() => {
                  const measured = bundle.defects.filter(
                    (d) => typeof d.opportunityDays === "number"
                  );
                  const maxDays = measured.reduce(
                    (m, d) => Math.max(m, d.opportunityDays ?? 0),
                    0
                  );
                  const avgDays =
                    measured.length > 0
                      ? Math.round(
                          measured.reduce((s, d) => s + (d.opportunityDays ?? 0), 0) /
                            measured.length
                        )
                      : null;

                  return (
                    <>
                      <section className="quickstart-card" style={{ marginBottom: "20px" }}>
                        <h2 className="quickstart-card-title" style={{ marginBottom: "14px" }}>
                          Observed detectability intervals
                        </h2>
                        <dl className="summary-strip" style={{ marginBottom: "16px" }}>
                          <div className="summary-item">
                            <dt>Measured defects</dt>
                            <dd>
                              {measured.length} / {bundle.defects.length}
                            </dd>
                          </div>
                          <div className="summary-item">
                            <dt>Longest observed span</dt>
                            <dd>{measured.length > 0 ? `${maxDays} days` : "UNKNOWN"}</dd>
                          </div>
                          <div className="summary-item">
                            <dt>Average observed span</dt>
                            <dd>{avgDays !== null ? `${avgDays} days` : "UNKNOWN"}</dd>
                          </div>
                          <div className="summary-item">
                            <dt>Actual discovery dates</dt>
                            <dd>UNKNOWN (not fabricated)</dd>
                          </div>
                        </dl>

                        {measured.length < bundle.defects.length && (() => {
                          const reasons = bundle.defects
                            .filter((d) => !d.earliestObservedRev)
                            .map((d) => explainUnknownDefect(d.defectId, bundle.matrix))
                            .filter((r): r is NonNullable<typeof r> => r !== null);
                          const hasAllPassed = reasons.some((r) => r.kind === "all_passed");
                          const hasUntested = reasons.some((r) => r.kind === "untested");
                          const hasErrors = reasons.some((r) => r.kind === "non_assertion_error");
                          return (
                            <div
                              className="info-box"
                              style={{ marginBottom: "14px", background: "var(--workspace-bg)" }}
                              data-testid="debt-unknown-guide"
                            >
                              <h3 className="detail-heading" style={{ marginBottom: "4px" }}>
                                Why does it say UNKNOWN here?
                              </h3>
                              <ul className="untested-guide-steps" style={{ marginBottom: "10px" }}>
                                {hasAllPassed && (
                                  <li>
                                    <strong>Every version we tested passed:</strong> that usually
                                    means we only checked <em>newer</em> code after the bug was
                                    already fixed. To find when it was broken, click{" "}
                                    <strong>Open Engine and settings</strong> and press{" "}
                                    <strong>Scan local repository</strong> again (so older code is
                                    included), or paste an older commit code in{" "}
                                    <strong>Transplantation lab</strong>.
                                  </li>
                                )}
                                {hasUntested && (
                                  <li>
                                    <strong>We haven&apos;t tested these bugs yet:</strong> we
                                    never guess answers. Go to <strong>Engine and settings</strong>,
                                    click <strong>Analyze bug</strong> on a fix commit, then open{" "}
                                    <strong>Transplantation lab</strong> and click{" "}
                                    <strong>Sweep all revisions in Docker</strong>.
                                  </li>
                                )}
                                {hasErrors && (
                                  <li>
                                    <strong>The test couldn&apos;t run yet:</strong> usually a
                                    missing package (like <code>node_modules</code> or{" "}
                                    <code>pytest</code>). Open{" "}
                                    <strong>Transplantation lab</strong> and follow the fix box
                                    under the error message.
                                  </li>
                                )}
                                <li>
                                  <strong>Why Discovery &amp; Report dates are UNKNOWN:</strong> Git
                                  only saves the date a change was committed, not the day a person
                                  first noticed the bug, so we never make those dates up.
                                </li>
                              </ul>
                              <div className="btn-row">
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  onClick={() => navigate("transplant")}
                                >
                                  Open Transplantation lab
                                </button>
                                <button
                                  type="button"
                                  className="btn"
                                  onClick={() => navigate("settings")}
                                >
                                  Open Engine and settings
                                </button>
                              </div>
                            </div>
                          );
                        })()}

                        <div className="data-grid-wrap">
                          <table className="data-grid">
                            <thead>
                              <tr>
                                <th>Issue</th>
                                <th>Defect</th>
                                <th>Observed span</th>
                                <th>Earliest failing rev</th>
                                <th>Report date</th>
                                <th>Repair date</th>
                                <th>Discovery date</th>
                              </tr>
                            </thead>
                            <tbody>
                              {bundle.defects.map((d) => {
                                const days = d.opportunityDays;
                                const pct =
                                  typeof days === "number" && maxDays > 0
                                    ? Math.max(6, Math.round((days / maxDays) * 100))
                                    : 0;
                                return (
                                  <tr key={d.defectId}>
                                    <td>
                                      <code>{d.issueRef}</code>
                                    </td>
                                    <td>{d.title}</td>
                                    <td style={{ minWidth: "150px" }}>
                                      {typeof days === "number" ? (
                                        <div>
                                          <strong style={{ fontSize: "13px" }}>
                                            {days} day{days === 1 ? "" : "s"}
                                          </strong>
                                          <div
                                            className="metric-bar-track"
                                            aria-hidden="true"
                                          >
                                            <div
                                              className="metric-bar-fill"
                                              style={{ width: `${pct}%` }}
                                            />
                                          </div>
                                        </div>
                                      ) : (
                                        <span className="epistemic-tag">UNKNOWN</span>
                                      )}
                                    </td>
                                    <td>
                                      <code>{d.earliestObservedRev ?? "UNKNOWN"}</code>
                                    </td>
                                    <td>{d.reportDate ? d.reportDate.slice(0, 10) : "UNKNOWN"}</td>
                                    <td>{d.repairDate ? d.repairDate.slice(0, 10) : "UNKNOWN"}</td>
                                    <td>{d.discoveryDate ?? "UNKNOWN"}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </section>

                      <div className="quickstart-grid">
                        <section className="quickstart-card">
                          <h2 className="quickstart-card-title">What is detection debt?</h2>
                          <p className="quickstart-card-desc">
                            <strong>Detection debt</strong> is the elapsed time between the{" "}
                            <strong>earliest older commit</strong> where a bug&apos;s regression
                            test actually failed and the date the bug was reported or fixed.
                          </p>
                          <p className="field-hint" style={{ marginTop: "auto" }}>
                            It measures <em>retrospective detectability</em>, not blame. A long span
                            does not prove someone could have known to write that test earlier.
                          </p>
                        </section>

                        <section className="quickstart-card">
                          <h2 className="quickstart-card-title">
                            How to measure detection debt on your repo
                          </h2>
                          <ol className="docs-steps">
                            <li>
                              Connect the local engine and click <strong>Analyze bug</strong> on a{" "}
                              <code>fix:</code> commit.
                            </li>
                            <li>
                              Open <strong>Transplantation lab</strong>, approve the plan, and click{" "}
                              <strong>Sweep all revisions in Docker</strong>.
                            </li>
                            <li>
                              Return here or check <strong>Lifecycle timeline</strong> to see the
                              exact observed day span automatically filled in.
                            </li>
                          </ol>
                          <div className="btn-row" style={{ marginTop: "auto" }}>
                            <button
                              type="button"
                              className="btn btn-primary"
                              onClick={() => navigate("transplant")}
                            >
                              Open transplantation lab
                            </button>
                            <button
                              type="button"
                              className="btn"
                              onClick={() => navigate("lifecycle")}
                            >
                              View lifecycle timeline
                            </button>
                          </div>
                        </section>
                      </div>
                    </>
                  );
                })()}
              </div>
            </>
          )}

          {activeTab === "transplant" && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">Transplantation lab</h1>
                  <p className="page-subtitle">
                    Preview an immutable experiment plan before execution. Static mode never
                    executes untrusted repository code; explicit human approval is required and AI
                    cannot grant approval.
                  </p>
                </div>
              </div>
              <div className="workspace-body" style={{ maxWidth: "960px" }}>
                <div className="form-grid form-grid-transplant">
                  <label className="field">
                    <span className="field-label">Regression test</span>
                    <select
                      aria-label="Select regression test"
                      value={txTestId}
                      onChange={(e) => {
                        setTxTestId(e.target.value);
                        setHumanApproved(false);
                        setTxPlan(null);
                        setTxPlanError(null);
                      }}
                    >
                      {bundle.defects.map((d) => {
                        const raw = `${d.issueRef}: ${d.regressionTest}`;
                        const label = raw.length > 52 ? `${raw.slice(0, 49)}...` : raw;
                        return (
                          <option key={d.defectId} value={d.defectId} title={raw}>
                            {label}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label">Target revision</span>
                    <select
                      aria-label="Select target revision"
                      value={dropdownTxTargetRev}
                      onChange={(e) => {
                        setTxTargetRev(e.target.value);
                        setTxCustomRev("");
                        setHumanApproved(false);
                        setTxPlan(null);
                        setTxPlanError(null);
                      }}
                    >
                      <optgroup
                        label={`${bundle.repository.sampledRevisions.length} evenly spaced matrix revisions (oldest to newest)`}
                      >
                        {bundle.repository.sampledRevisions.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </optgroup>
                      {scannedHistory &&
                        scannedHistory.revisions.length >
                          bundle.repository.sampledRevisions.length && (
                          <optgroup label="All scanned commits (pick older/pre-fix)">
                            {[...scannedHistory.revisions]
                              .reverse()
                              .filter(
                                (rev) =>
                                  !bundle.repository.sampledRevisions.includes(
                                    rev.sha.slice(0, 8)
                                  )
                              )
                              .map((rev) => {
                                const shortSha = rev.sha.slice(0, 8);
                                const subj =
                                  rev.subject.length > 34
                                    ? `${rev.subject.slice(0, 31)}...`
                                    : rev.subject;
                                return (
                                  <option key={rev.sha} value={shortSha} title={rev.subject}>
                                    {shortSha} · {subj}
                                  </option>
                                );
                              })}
                          </optgroup>
                        )}
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label">Adaptation mode</span>
                    <select
                      aria-label="Select adaptation mode"
                      value={txMode}
                      onChange={(e) => {
                        setTxMode(
                          e.target.value as
                            | "EXACT"
                            | "MECHANICAL_ADAPTATION"
                            | "ASSISTED_ADAPTATION"
                        );
                        setHumanApproved(false);
                        setTxPlan(null);
                        setTxPlanError(null);
                      }}
                    >
                      <option value="EXACT">EXACT (assertions untouched)</option>
                      <option value="MECHANICAL_ADAPTATION">MECHANICAL_ADAPTATION</option>
                      <option value="ASSISTED_ADAPTATION">ASSISTED_ADAPTATION</option>
                    </select>
                  </label>
                </div>

                <div className="info-box">
                  <h2 className="detail-heading">Immutable experiment protocol summary</h2>
                  <dl className="summary-strip" style={{ margin: "12px 0", background: "var(--workspace-bg)" }}>
                    <div className="summary-item">
                      <dt>Test</dt>
                      <dd>
                        <code>{txDefect.regressionTest}</code>
                      </dd>
                    </div>
                    <div className="summary-item">
                      <dt>Target revision</dt>
                      <dd>
                        <code>{activeTxTargetRev}</code>
                      </dd>
                    </div>
                    <div className="summary-item">
                      <dt>Mode</dt>
                      <dd>
                        <code>{txMode}</code>
                      </dd>
                    </div>
                    <div className="summary-item">
                      <dt>Network</dt>
                      <dd>
                        <code>none</code>
                      </dd>
                    </div>
                    <div className="summary-item">
                      <dt>Root filesystem</dt>
                      <dd>
                        <code>read-only</code>
                      </dd>
                    </div>
                    <div className="summary-item">
                      <dt>Container user</dt>
                      <dd>
                        <code>65534:65534</code>
                      </dd>
                    </div>
                  </dl>
                  <label className="field" style={{ maxWidth: "420px", marginBottom: "12px" }}>
                    <span className="field-label">Custom commit SHA or tag (optional override)</span>
                    <input
                      type="text"
                      value={txCustomRev}
                      onChange={(e) => {
                        setTxCustomRev(e.target.value);
                        setHumanApproved(false);
                        setTxPlan(null);
                        setTxPlanError(null);
                      }}
                      placeholder="e.g. abc1234 or v1.0.0"
                    />
                    <span className="field-hint">
                      Overrides the dropdown above for <strong>Create approved experiment plan</strong>{" "}
                      and <strong>Run in isolated Docker</strong>, letting you test any commit or tag
                      even outside the scan window.
                    </span>
                  </label>
                  <label className="field" style={{ maxWidth: "420px", marginBottom: "12px" }}>
                    <span className="field-label">
                      Custom sweep revisions (optional comma-separated, max 15)
                    </span>
                    <input
                      type="text"
                      value={txCustomSweepRevs}
                      onChange={(e) => {
                        setTxCustomSweepRevs(e.target.value);
                        setTxSweepResult(null);
                      }}
                      placeholder="e.g. ada2e47d, 5a4ffb16, 70c493f6"
                    />
                    <span className="field-hint">
                      Leave blank to sweep the {bundle.repository.sampledRevisions.length} evenly
                      spaced matrix columns, or paste your own list of commits/tags (up to 15).
                    </span>
                  </label>
                  <label className="field" style={{ maxWidth: "420px", marginBottom: "12px" }}>
                    <span className="field-label">Container image (optional override)</span>
                    <input
                      type="text"
                      value={txCustomImage}
                      onChange={(e) => setTxCustomImage(e.target.value)}
                      placeholder="Auto: python:3.12-slim or node:20-alpine"
                    />
                    <span className="field-hint">
                      Default images (<code>python:3.12-slim</code>, <code>node:20-alpine</code>)
                      run offline with no repo packages. If tests import external dependencies,
                      supply a local pre-built image name here.
                    </span>
                  </label>
                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={humanApproved}
                      onChange={(e) => {
                        setHumanApproved(e.target.checked);
                        if (!e.target.checked) {
                          setTxPlan(null);
                          setTxRunResult(null);
                          setTxSweepResult(null);
                          setTxRunError(null);
                        }
                      }}
                    />
                    <span>
                      I confirm explicit human review of this immutable experiment plan. Automated
                      assistants and AI components cannot grant execution approval.
                    </span>
                  </label>
                  <div className="btn-row">
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!humanApproved || txPlanLoading}
                      onClick={handleCreateExperimentPlan}
                    >
                      {txPlanLoading
                        ? "Creating plan..."
                        : engineCaps
                          ? "Create approved experiment plan"
                          : "Preview immutable plan digest"}
                    </button>
                    {engineCaps && scannedRepo && txTestFilePath && (
                      <>
                        <button
                          type="button"
                          className="btn"
                          disabled={
                            !humanApproved ||
                            !engineCaps.isolation_ready ||
                            txRunLoading ||
                            txSweepLoading
                          }
                          onClick={handleRunExperiment}
                        >
                          {txRunLoading ? "Running in Docker..." : "Run in isolated Docker"}
                        </button>
                        <button
                          type="button"
                          className="btn"
                          disabled={
                            !humanApproved ||
                            !engineCaps.isolation_ready ||
                            txRunLoading ||
                            txSweepLoading
                          }
                          onClick={handleSweepExperiment}
                        >
                          {txSweepLoading
                            ? `Sweeping ${sweepTargetRevs.length} revisions...`
                            : parsedCustomSweepRevs.length > 0
                              ? `Sweep ${parsedCustomSweepRevs.length} custom revision${parsedCustomSweepRevs.length === 1 ? "" : "s"} in Docker`
                              : `Sweep all ${bundle.repository.sampledRevisions.length} revisions in Docker`}
                        </button>
                      </>
                    )}
                  </div>
                  {(txPlanLoading || txRunLoading || txSweepLoading) && (
                    <ProgressBar
                      label={
                        txSweepLoading
                          ? txSweepProgress
                            ? `Sweeping revision ${txSweepProgress.completed} of ${txSweepProgress.total} (${txSweepProgress.revision}: ${txSweepProgress.outcome})...`
                            : `Sweeping ${sweepTargetRevs.length} revisions in isolated Docker...`
                          : txRunLoading
                            ? "Running regression test in isolated Docker..."
                            : "Creating immutable experiment plan..."
                      }
                      percent={
                        txSweepLoading && txSweepProgress
                          ? (txSweepProgress.completed / txSweepProgress.total) * 100
                          : null
                      }
                      note={
                        txPlanLoading
                          ? "Computing SHA-256 digest of the approved experiment protocol."
                          : "Each revision runs inside a hardened offline container (--network=none). Do not close this tab until it finishes."
                      }
                      testId="docker-progress"
                    />
                  )}
                  {engineCaps && scannedRepo && !txTestFilePath && (
                    <p className="field-hint" style={{ marginTop: "8px" }}>
                      To execute this commit in Docker, run <strong>Analyze bug</strong> first in{" "}
                      <strong>Engine and settings</strong> so BugRewind knows which test file to
                      transplant.
                    </p>
                  )}
                  {txPlanError && <div className="error-banner">{txPlanError}</div>}
                  {txRunError && <div className="error-banner">{txRunError}</div>}
                  {txSweepResult && (
                    <div
                      className="info-box"
                      style={{ marginTop: "16px", background: "var(--workspace-bg)" }}
                    >
                      <div className="section-header" style={{ marginBottom: "8px" }}>
                        <h3 className="detail-heading">
                          Revision sweep complete ({txSweepResult.tested_count} tested)
                        </h3>
                        <span className="epistemic-tag">{txSweepResult.epistemic_category}</span>
                      </div>
                      <dl className="summary-strip" style={{ marginBottom: "12px" }}>
                        <div className="summary-item">
                          <dt>Earliest failing commit</dt>
                          <dd>
                            <code>{txSweepResult.earliest_failing_revision ?? "None observed"}</code>
                          </dd>
                        </div>
                        <div className="summary-item">
                          <dt>Observed detectability span</dt>
                          <dd>
                            <strong>
                              {txSweepResult.observed_span_days !== null
                                ? `${txSweepResult.observed_span_days} day${txSweepResult.observed_span_days === 1 ? "" : "s"}`
                                : "Unknown (no failing commit)"}
                            </strong>
                          </dd>
                        </div>
                        <div className="summary-item">
                          <dt>Fix date</dt>
                          <dd>
                            {txSweepResult.fix_date
                              ? txSweepResult.fix_date.slice(0, 10)
                              : "UNKNOWN"}
                          </dd>
                        </div>
                      </dl>
                      <div className="data-grid-wrap" style={{ marginBottom: "10px" }}>
                        <table className="data-grid">
                          <thead>
                            <tr>
                              <th>Revision</th>
                              <th>Date</th>
                              <th>Outcome</th>
                              <th>Exit code</th>
                            </tr>
                          </thead>
                          <tbody>
                            {txSweepResult.results.map((r) => (
                              <tr key={r.target_revision}>
                                <td>
                                  <code>{r.target_revision}</code>
                                </td>
                                <td>{r.revision_date ? r.revision_date.slice(0, 10) : "UNKNOWN"}</td>
                                <td>
                                  <code>{r.outcome}</code>
                                </td>
                                <td>{r.exit_code ?? "timeout"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="field-hint">{txSweepResult.caveat}</p>
                      {(() => {
                        const firstImportFailure = txSweepResult.results.find(
                          (r) => r.outcome === "IMPORT_FAILURE"
                        );
                        if (!firstImportFailure) return null;
                        return (
                          <ImportFailureGuide
                            repoName={scannedRepo?.name ?? bundle.repository.name}
                            repoPath={scannedRepo?.resolved_path ?? scanPath}
                            testFilePath={txSweepResult.test_file_path}
                            outputExcerpt={firstImportFailure.output_excerpt}
                            onUseImage={(imageTag) => {
                              setTxCustomImage(imageTag);
                              setTxRunError(null);
                            }}
                          />
                        );
                      })()}
                      <div className="btn-row" style={{ marginTop: "10px" }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => navigate("matrix")}
                        >
                          View updated Detectability matrix
                        </button>
                        <button
                          type="button"
                          className="btn"
                          onClick={() => navigate("debt")}
                        >
                          View Detection debt
                        </button>
                      </div>
                    </div>
                  )}
                  {txRunResult && (
                    <div className="info-box" style={{ marginTop: "16px", background: "var(--workspace-bg)" }}>
                      <div className="section-header" style={{ marginBottom: "8px" }}>
                        <h3 className="detail-heading">
                          Container execution result: <code>{txRunResult.outcome}</code>
                        </h3>
                        <span className="epistemic-tag">{txRunResult.epistemic_category}</span>
                      </div>
                      <dl className="summary-strip" style={{ marginBottom: "10px" }}>
                        <div className="summary-item">
                          <dt>Exit code</dt>
                          <dd>
                            <code>{txRunResult.exit_code ?? "timeout"}</code>
                          </dd>
                        </div>
                        <div className="summary-item">
                          <dt>Runtime / image</dt>
                          <dd>
                            <code>
                              {txRunResult.runtime} · {txRunResult.container_image}
                            </code>
                          </dd>
                        </div>
                        <div className="summary-item">
                          <dt>Output digest</dt>
                          <dd>
                            <code>{txRunResult.raw_output_digest.slice(0, 16)}</code>
                          </dd>
                        </div>
                      </dl>
                      <div className="cli-block" style={{ marginBottom: "10px" }}>
                        <div className="cli-block-head">
                          <span className="cli-label">Captured container output</span>
                        </div>
                        <code className="cli-cmd">{txRunResult.output_excerpt}</code>
                      </div>
                      {txRunResult.notes.map((note) => (
                        <p key={note} className="field-hint" style={{ margin: "4px 0" }}>
                          {note}
                        </p>
                      ))}
                      {txRunResult.outcome === "IMPORT_FAILURE" && (
                        <ImportFailureGuide
                          repoName={scannedRepo?.name ?? bundle.repository.name}
                          repoPath={scannedRepo?.resolved_path ?? scanPath}
                          testFilePath={txRunResult.test_file_path}
                          onUseImage={(imageTag) => {
                            setTxCustomImage(imageTag);
                            setTxRunError(null);
                          }}
                        />
                      )}
                      <div className="btn-row" style={{ marginTop: "10px" }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => navigate("matrix")}
                        >
                          View updated Detectability matrix
                        </button>
                      </div>
                    </div>
                  )}
                  {txPlan && (
                    <div style={{ marginTop: "16px" }}>
                      <div className="section-header" style={{ marginBottom: "8px" }}>
                        <h3 className="detail-heading">
                          {txPlan.status === "PLANNED_AWAITING_CONTAINER_RUN"
                            ? "Approved experiment plan (server-verified)"
                            : "Immutable plan preview (static mode)"}
                        </h3>
                        <span className="epistemic-tag">{txPlan.status}</span>
                      </div>
                      <dl className="summary-strip" style={{ marginBottom: "12px", background: "var(--workspace-bg)" }}>
                        <div className="summary-item">
                          <dt>SHA-256 plan digest</dt>
                          <dd>
                            <code>{txPlan.plan_digest.slice(0, 16)}</code>
                          </dd>
                        </div>
                        <div className="summary-item">
                          <dt>Container runtime</dt>
                          <dd>
                            <code>{txPlan.isolation_runtime ?? "not connected"}</code>
                          </dd>
                        </div>
                        <div className="summary-item">
                          <dt>Isolation ready</dt>
                          <dd>{txPlan.isolation_ready ? "Yes" : "No"}</dd>
                        </div>
                      </dl>
                      <CopyCommand
                        label="Security blueprint (read-only preview, do not run manually)"
                        command={txPlan.command_preview.join(" ")}
                        hint={txPlan.epistemic_note}
                      />
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === "crossrepo" && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">Cross-repository analysis</h1>
                  <p className="page-subtitle">
                    Compare defect coverage across multiple repositories while keeping every
                    sample size and denominator explicit. Correlations do not imply causation.
                  </p>
                </div>
              </div>
              <div className="workspace-body" style={{ maxWidth: "1080px" }}>
                {(() => {
                  const usingReal = savedBundles.length > 0;
                  const entries = usingReal
                    ? savedBundles.map((b) => {
                        const sampled = b.repository.sampledRevisions;
                        const cells = b.matrix.length * sampled.length;
                        const obs = b.matrix.reduce(
                          (acc, r) =>
                            acc +
                            sampled.filter((rev) => {
                              const st = r.cells[rev]?.status ?? "UNTESTED";
                              return st !== "UNTESTED" && st !== "UNKNOWN";
                            }).length,
                          0
                        );
                        return {
                          id: b.repository_id,
                          name: b.repository.name,
                          language: b.repository.language,
                          defects: b.defects.length,
                          observed: obs,
                          total: cells,
                        };
                      })
                    : [
                        {
                          id: "syn-auth",
                          name: "acme/auth-core (synthetic)",
                          language: "Python",
                          defects: 3,
                          observed: 13,
                          total: 15,
                        },
                        {
                          id: "syn-billing",
                          name: "acme/billing-web (synthetic)",
                          language: "TypeScript",
                          defects: 2,
                          observed: 7,
                          total: 10,
                        },
                      ];

                  const totalDefects = entries.reduce((s, e) => s + e.defects, 0);
                  const totalObserved = entries.reduce((s, e) => s + e.observed, 0);
                  const totalCellsAll = entries.reduce((s, e) => s + e.total, 0);
                  const pooledRatio =
                    totalCellsAll > 0 ? (totalObserved / totalCellsAll).toFixed(4) : "N/A";

                  return (
                    <>
                      <section className="quickstart-card" style={{ marginBottom: "20px" }}>
                        <div className="section-header" style={{ marginBottom: "14px" }}>
                          <h2 className="quickstart-card-title" style={{ marginBottom: 0 }}>
                            {usingReal ? "Live saved repositories" : "Synthetic example preview"}
                          </h2>
                          <span className="epistemic-tag">
                            {usingReal ? "OBSERVED / SAVED" : "ILLUSTRATIVE ONLY"}
                          </span>
                        </div>

                        <dl className="summary-strip" style={{ marginBottom: "16px" }}>
                          <div className="summary-item">
                            <dt>Repositories</dt>
                            <dd>{entries.length}</dd>
                          </div>
                          <div className="summary-item">
                            <dt>Total defects</dt>
                            <dd>{totalDefects}</dd>
                          </div>
                          <div className="summary-item">
                            <dt>Observed / sampled cells</dt>
                            <dd>
                              {totalObserved} / {totalCellsAll}
                            </dd>
                          </div>
                          <div className="summary-item">
                            <dt>Pooled coverage ratio</dt>
                            <dd>
                              <strong>{pooledRatio}</strong>
                            </dd>
                          </div>
                        </dl>

                                                <div className="data-grid-wrap">
                          <table className="data-grid">
                            <thead>
                              <tr>
                                <th>Repository</th>
                                <th>Language / branch</th>
                                <th>Defects</th>
                                <th>Observed / sampled</th>
                                <th>Coverage</th>
                              </tr>
                            </thead>
                            <tbody>
                              {entries.map((row) => {
                                const pct =
                                  row.total > 0 ? Math.round((row.observed / row.total) * 100) : 0;
                                return (
                                  <tr key={row.id}>
                                    <td>{row.name}</td>
                                    <td>{row.language}</td>
                                    <td>{row.defects}</td>
                                    <td>
                                      {row.observed} / {row.total}
                                    </td>
                                    <td style={{ minWidth: "150px" }}>
                                      <div>
                                        <span style={{ fontSize: "12.5px" }}>
                                          {row.total > 0
                                            ? `${(row.observed / row.total).toFixed(4)} (${pct}%)`
                                            : "N/A"}
                                        </span>
                                        <div
                                          className="metric-bar-track"
                                          aria-hidden="true"
                                        >
                                          <div
                                            className="metric-bar-fill"
                                            style={{ width: `${pct}%` }}
                                          />
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                              <tr>
                                <td>
                                  <strong>Pooled total</strong>
                                </td>
                                <td>Mixed</td>
                                <td>
                                  <strong>{totalDefects}</strong>
                                </td>
                                <td>
                                  <strong>
                                    {totalObserved} / {totalCellsAll}
                                  </strong>
                                </td>
                                <td>
                                  <strong>{pooledRatio}</strong>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </section>

                      <div className="quickstart-grid">
                        <section className="quickstart-card">
                          <h2 className="quickstart-card-title">
                            Why sample denominators stay visible
                          </h2>
                          <p className="quickstart-card-desc">
                            Bare percentages hide small sample sizes. BugRewind always reports raw{" "}
                            <strong>observed / sampled</strong> cell counts alongside every ratio so
                            large and small repositories are compared honestly.
                          </p>
                          <p className="field-hint" style={{ marginTop: "auto" }}>
                            Note: Untested cells are never interpolated or counted as passing.
                          </p>
                        </section>

                        <section className="quickstart-card">
                          <h2 className="quickstart-card-title">
                            Add more repositories to compare
                          </h2>
                          <p className="quickstart-card-desc">
                            Scan additional local Git repositories or import exported BugRewind JSON
                            bundles. Every saved repository automatically updates this table and the
                            pooled total.
                          </p>
                          <div className="btn-row" style={{ marginTop: "auto" }}>
                            <button
                              type="button"
                              className="btn btn-primary"
                              onClick={() => navigate("settings")}
                            >
                              Scan local repository
                            </button>
                            <button
                              type="button"
                              className="btn"
                              onClick={() => navigate("library")}
                            >
                              Import JSON bundle
                            </button>
                          </div>
                        </section>
                      </div>
                    </>
                  );
                })()}
              </div>
            </>
          )}

          {activeTab === "library" && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">Reports and library</h1>
                  <p className="page-subtitle">
                    Export the active investigation with CSV formula-injection guards and HTML
                    escaping, or import a portable BugRewind JSON bundle (
                    <code>schema_version: 1.0.0</code>).
                  </p>
                </div>
              </div>
              <div
                className="info-box untested-guide"
                style={{ marginTop: "0" }}
                data-testid="library-guide"
              >
                <h2 className="detail-heading" style={{ marginBottom: "4px" }}>
                  Which file should I export?
                </h2>
                <ul className="untested-guide-steps">
                  <li>
                    <strong>Export JSON:</strong> saves your whole investigation (commits, matrix,
                    and test results). Use <strong>Import JSON</strong> later to pick up right where
                    you left off.
                  </li>
                  <li>
                    <strong>Export CSV:</strong> opens your matrix in Excel or Google Sheets.
                  </li>
                  <li>
                    <strong>Export Markdown:</strong> clean summary you can paste into a GitHub
                    issue, pull request, or README.
                  </li>
                  <li>
                    <strong>Export HTML:</strong> printable, read-only web report you can share with
                    anyone.
                  </li>
                </ul>
              </div>
              <div className="command-bar" role="toolbar" aria-label="Report actions">
                <div className="command-bar-left">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() =>
                      downloadText(
                        `${bundle.investigation_id}.json`,
                        JSON.stringify(bundle, null, 2),
                        "application/json"
                      )
                    }
                  >
                    Export JSON
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() =>
                      downloadText(
                        `${bundle.investigation_id}.csv`,
                        exportDetectabilityCsv(bundle),
                        "text/csv"
                      )
                    }
                  >
                    Export CSV
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() =>
                      downloadText(
                        `${bundle.investigation_id}.md`,
                        exportMarkdownReport(bundle),
                        "text/markdown"
                      )
                    }
                  >
                    Export Markdown
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() =>
                      downloadText(
                        `${bundle.investigation_id}.html`,
                        exportSafeHtmlReport(bundle),
                        "text/html"
                      )
                    }
                  >
                    Export safe HTML
                  </button>
                </div>
                <div className="command-bar-right">
                  <label className="btn">
                    Import JSON
                    <input
                      type="file"
                      accept="application/json"
                      onChange={handleImport}
                      style={{ display: "none" }}
                    />
                  </label>
                  <button
                    type="button"
                    className="btn btn-subtle"
                    onClick={() => {
                      setBundle(SYNTHETIC_DEMO);
                      setSavedBundles([]);
                      setImportError(null);
                    }}
                  >
                    Reset demo
                  </button>
                </div>
              </div>
              <div className="workspace-body">
                <dl className="summary-strip">
                  <div className="summary-item">
                    <dt>Investigation ID</dt>
                    <dd>
                      <code>{bundle.investigation_id}</code>
                    </dd>
                  </div>
                  <div className="summary-item">
                    <dt>Schema version</dt>
                    <dd>
                      <code>{bundle.schema_version}</code>
                    </dd>
                  </div>
                  <div className="summary-item">
                    <dt>Source kind</dt>
                    <dd>
                      <code>{bundle.sourceKind}</code>
                    </dd>
                  </div>
                </dl>
                {importError && <div className="error-banner">{importError}</div>}
              </div>
            </>
          )}

          {activeTab === "ai" && (
            <AiWorkspace
              bundle={bundle}
              engineConnected={engineCaps !== null}
              engineUrl={engineUrl}
              engineToken={engineToken}
            />
          )}

          {activeTab === "settings" && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">Engine and settings</h1>
                  <p className="page-subtitle">
                    Connect strictly to a loopback BugRewind engine (<code>127.0.0.1</code> /{" "}
                    <code>localhost</code>). Ephemeral bearer tokens remain in memory only and are
                    never persisted to browser storage.
                  </p>
                </div>
              </div>
              <div className="workspace-body" style={{ maxWidth: "900px" }}>
                <section className="section">
                  <div className="section-header">
                    <h2 className="section-title">Local engine connection</h2>
                  </div>
                  <div className="form-grid">
                    <label className="field">
                      <span className="field-label">Engine URL</span>
                      <input
                        type="url"
                        value={engineUrl}
                        onChange={(e) => setEngineUrl(e.target.value)}
                      />
                    </label>
                    <label className="field">
                      <span className="field-label">Ephemeral bearer token</span>
                      <input
                        type="password"
                        value={engineToken}
                        onChange={(e) => setEngineToken(e.target.value)}
                        placeholder="Paste session token"
                      />
                    </label>
                  </div>
                  <div className="btn-row">
                    <button type="button" className="btn btn-primary" onClick={handleConnectEngine}>
                      Connect local engine
                    </button>
                  </div>
                  {engineError && <div className="error-banner">{engineError}</div>}
                  {engineCaps && (
                    <dl className="summary-strip" style={{ marginTop: "14px" }}>
                      <div className="summary-item">
                        <dt>Engine version</dt>
                        <dd>
                          <code>{engineCaps.version}</code>
                        </dd>
                      </div>
                      <div className="summary-item">
                        <dt>Isolation runtime</dt>
                        <dd>
                          <code>{engineCaps.isolation_runtime ?? "UNAVAILABLE"}</code>
                        </dd>
                      </div>
                      <div className="summary-item">
                        <dt>Shell endpoints</dt>
                        <dd>
                          <code>{String(engineCaps.shell_endpoints_enabled)}</code>
                        </dd>
                      </div>
                    </dl>
                  )}
                </section>

                {engineCaps && (
                  <section className="section">
                    <div className="section-header">
                      <h2 className="section-title">Scan a local Git repository (read-only)</h2>
                      <span className="section-meta">
                        Real data from your connected engine (never modifies the repo)
                      </span>
                    </div>
                    <div className="form-grid">
                      <label className="field">
                        <span className="field-label">Local repository path</span>
                        <input
                          type="text"
                          value={scanPath}
                          onChange={(e) => setScanPath(e.target.value)}
                          placeholder="e.g. C:\path\to\DevTrack or .."
                        />
                      </label>
                      <label className="field">
                        <span className="field-label">Max commits</span>
                        <select
                          value={scanMaxCommits}
                          onChange={(e) => setScanMaxCommits(Number(e.target.value))}
                        >
                          <option value={20}>20 commits</option>
                          <option value={50}>50 commits</option>
                          <option value={100}>100 commits</option>
                        </select>
                      </label>
                    </div>
                    <div className="btn-row">
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleScanLocalRepo}
                        disabled={scanLoading}
                      >
                        {scanLoading ? "Scanning..." : "Scan local repository"}
                      </button>
                      {scannedRepo && (
                        <button
                          type="button"
                          className="btn"
                          onClick={() => navigate("overview")}
                        >
                          Open {scannedRepo.name} in Observatory
                        </button>
                      )}
                    </div>
                    {scanLoading && (
                      <ProgressBar
                        label="Scanning local Git repository (read-only)..."
                        note="Reading commit history without modifying your repository."
                        testId="scan-progress"
                      />
                    )}
                    {analyzingSha && (
                      <ProgressBar
                        label={`Analyzing commit ${analyzingSha.slice(0, 8)}...`}
                        note="Inspecting diff to find modified test files and candidate introducing commits."
                        testId="analyze-progress"
                      />
                    )}
                    {scanError && <div className="error-banner">{scanError}</div>}
                    {scannedRepo && scannedHistory && (
                      <div style={{ marginTop: "16px" }}>
                        <dl className="summary-strip">
                          <div className="summary-item">
                            <dt>Repository</dt>
                            <dd>{scannedRepo.name}</dd>
                          </div>
                          <div className="summary-item">
                            <dt>Branch</dt>
                            <dd>
                              <code>{scannedRepo.default_branch ?? "DETACHED"}</code>
                            </dd>
                          </div>
                          <div className="summary-item">
                            <dt>HEAD commit</dt>
                            <dd>
                              <code>{scannedRepo.head_commit?.slice(0, 8) ?? "NONE"}</code>
                            </dd>
                          </div>
                          <div className="summary-item">
                            <dt>Scanned commits</dt>
                            <dd>
                              {scannedHistory.revisions.length}
                              {scannedHistory.truncated ? "+" : ""}
                            </dd>
                          </div>
                          <div className="summary-item">
                            <dt>Scan digest</dt>
                            <dd>
                              <code>{scannedHistory.scan_digest.slice(0, 12)}</code>
                            </dd>
                          </div>
                        </dl>
                        <div ref={analysisPanelRef} style={{ scrollMarginTop: "72px" }}>
                          {analysisError && (
                            <div className="error-banner" style={{ marginTop: "12px" }}>
                              {analysisError}
                            </div>
                          )}

                          {commitAnalysis && (
                            <div className="info-box" style={{ marginTop: "12px", marginBottom: "16px" }}>
                              <div className="section-header">
                                <h3 className="detail-heading">
                                  Bug analysis: <code>{commitAnalysis.commit_sha.slice(0, 8)}</code>{" "}
                                  {commitAnalysis.subject}
                                </h3>
                                <span className="section-meta">
                                  {commitAnalysis.author} · {commitAnalysis.date.slice(0, 10)}
                                </span>
                              </div>
                              <div className="hero-actions" style={{ marginTop: "8px", marginBottom: "12px" }}>
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  onClick={() => navigate("defects")}
                                >
                                  View updated Defects and tests
                                </button>
                                <button
                                  type="button"
                                  className="btn"
                                  onClick={() => navigate("lifecycle")}
                                >
                                  View Lifecycle timeline
                                </button>
                              </div>

                              <h4 className="docs-subheading">
                                Candidate bug-introducing commits (real SZZ blame)
                              </h4>
                              {commitAnalysis.introduction_candidates.length === 0 ? (
                                <p className="prose">
                                  No SZZ blame candidates found (for example: added-only commit,
                                  comment/whitespace-only change, or initial commit). BugRewind never
                                  fabricates a root cause.
                                </p>
                              ) : (
                                <div className="data-grid-wrap" style={{ marginTop: "8px" }}>
                                  <table className="data-grid">
                                    <thead>
                                      <tr>
                                        <th>Earlier commit</th>
                                        <th>Date</th>
                                        <th>Subject</th>
                                        <th>Blamed lines</th>
                                        <th>Files</th>
                                        <th>Epistemic</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {commitAnalysis.introduction_candidates.map((cand) => (
                                        <tr key={cand.candidate_id}>
                                          <td>
                                            <code>{cand.candidate_commit_sha.slice(0, 8)}</code>
                                          </td>
                                          <td>
                                            {cand.candidate_date
                                              ? cand.candidate_date.slice(0, 10)
                                              : "UNKNOWN"}
                                          </td>
                                          <td>{cand.candidate_subject || "(no subject)"}</td>
                                          <td>{cand.blamed_line_count}</td>
                                          <td>
                                            <code>{cand.blamed_files.join(", ")}</code>
                                          </td>
                                          <td>
                                            <span className="epistemic-tag">
                                              {cand.epistemic_category}
                                            </span>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}

                              <h4 className="docs-subheading" style={{ marginTop: "16px" }}>
                                Discovered tests in this commit ({commitAnalysis.discovered_tests.length})
                              </h4>
                              {commitAnalysis.discovered_tests.length === 0 ? (
                                <p className="prose">
                                  No Python or JS/TS test files were modified in this commit.
                                </p>
                              ) : (
                                <div className="data-grid-wrap" style={{ marginTop: "8px" }}>
                                  <table className="data-grid">
                                    <thead>
                                      <tr>
                                        <th>Test name</th>
                                        <th>Framework</th>
                                        <th>Assertions</th>
                                        <th>Location</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {commitAnalysis.discovered_tests.map((t) => (
                                        <tr key={`${t.file_path}:${t.line_start}:${t.symbol_name}`}>
                                          <td>{t.symbol_name}</td>
                                          <td>
                                            <code>{t.framework}</code>
                                          </td>
                                          <td>{t.assertion_count}</td>
                                          <td>
                                            <code>
                                              {t.file_path}:{t.line_start}
                                            </code>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="data-grid-wrap">
                          <table className="data-grid">
                            <thead>
                              <tr>
                                <th>SHA</th>
                                <th>Date</th>
                                <th>Author</th>
                                <th>Subject</th>
                                <th>Analyze</th>
                              </tr>
                            </thead>
                            <tbody>
                              {scannedHistory.revisions.map((rev) => {
                                const isFix = /^fix(?:\([^)]+\))?:/i.test(rev.subject);
                                const prevAnalysis = commitAnalyses[rev.sha];
                                return (
                                  <tr
                                    key={rev.sha}
                                    className={
                                      commitAnalysis?.commit_sha === rev.sha ? "row-selected" : ""
                                    }
                                  >
                                    <td>
                                      <code>{rev.sha.slice(0, 8)}</code>
                                    </td>
                                    <td>{rev.author_timestamp.slice(0, 10)}</td>
                                    <td>{rev.author_name}</td>
                                    <td>
                                      {isFix && (
                                        <code style={{ marginRight: "6px" }}>FIX</code>
                                      )}
                                      {rev.subject}
                                    </td>
                                    <td>
                                      <button
                                        type="button"
                                        className={isFix ? "btn btn-primary" : "btn"}
                                        style={{ height: "26px", fontSize: "12px", padding: "0 8px" }}
                                        disabled={analyzingSha === rev.sha}
                                        onClick={() => handleAnalyzeCommit(rev.sha)}
                                      >
                                        {analyzingSha === rev.sha
                                          ? "Analyzing..."
                                          : prevAnalysis
                                            ? "Re-analyze"
                                            : "Analyze bug"}
                                      </button>
                                      {prevAnalysis && (
                                        <div style={{ fontSize: "11px", color: "var(--text-tertiary)", marginTop: "2px" }}>
                                          {prevAnalysis.introduction_candidates.length} SZZ ·{" "}
                                          {prevAnalysis.discovered_tests.length} test
                                          {prevAnalysis.discovered_tests.length === 1 ? "" : "s"}
                                        </div>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {engineCaps && (
                  <section className="section">
                    <div className="section-header">
                      <h2 className="section-title">Recent engine jobs</h2>
                      <button
                        type="button"
                        className="btn"
                        style={{ height: "28px", fontSize: "12px" }}
                        onClick={() => {
                          fetchEngineJobs(engineUrl, engineToken)
                            .then(setEngineJobs)
                            .catch(() => {});
                        }}
                      >
                        Refresh jobs
                      </button>
                    </div>
                    {engineJobs.length === 0 ? (
                      <p className="prose">
                        No jobs recorded yet in this engine session. Run a scan or Docker experiment
                        to see live job history.
                      </p>
                    ) : (
                      <div className="data-grid-wrap">
                        <table className="data-grid">
                          <thead>
                            <tr>
                              <th>Job ID</th>
                              <th>Kind</th>
                              <th>Status</th>
                              <th>Created</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {engineJobs.map((j) => (
                              <tr key={j.job_id}>
                                <td>
                                  <code>{j.job_id}</code>
                                </td>
                                <td>
                                  <code>{j.kind}</code>
                                </td>
                                <td>{j.status}</td>
                                <td>{j.created_at.slice(0, 19).replace("T", " ")}</td>
                                <td>
                                  <div className="btn-row" style={{ gap: "6px" }}>
                                    <button
                                      type="button"
                                      className="btn"
                                      style={{ height: "24px", fontSize: "11.5px", padding: "0 8px" }}
                                      onClick={() => {
                                        fetchJobEvents(engineUrl, engineToken, j.job_id)
                                          .then((text) =>
                                            setSelectedJobLog({ jobId: j.job_id, text })
                                          )
                                          .catch((err) =>
                                            setSelectedJobLog({
                                              jobId: j.job_id,
                                              text:
                                                err instanceof Error
                                                  ? err.message
                                                  : "Failed to load events.",
                                            })
                                          );
                                      }}
                                    >
                                      View log
                                    </button>
                                    {j.status !== "CANCELLED" && (
                                      <button
                                        type="button"
                                        className="btn"
                                        style={{
                                          height: "24px",
                                          fontSize: "11.5px",
                                          padding: "0 8px",
                                        }}
                                        onClick={() => {
                                          cancelEngineJob(engineUrl, engineToken, j.job_id)
                                            .then(() =>
                                              fetchEngineJobs(engineUrl, engineToken).then(
                                                setEngineJobs
                                              )
                                            )
                                            .catch(() => {});
                                        }}
                                      >
                                        Cancel
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    {selectedJobLog && (
                      <div className="cli-block" style={{ marginTop: "12px" }}>
                        <div className="cli-block-head">
                          <span className="cli-label">
                            SSE event log: {selectedJobLog.jobId}
                          </span>
                          <button
                            type="button"
                            className="copy-btn"
                            onClick={() => setSelectedJobLog(null)}
                          >
                            Close
                          </button>
                        </div>
                        <code className="cli-cmd">{selectedJobLog.text}</code>
                      </div>
                    )}
                  </section>
                )}

                <section className="section">
                  <div className="section-header">
                    <h2 className="section-title">Local engine quickstart</h2>
                    <span className="section-meta">
                      Origin security: default server allows <code>http://localhost:5173</code> and{" "}
                      <code>http://127.0.0.1:5173</code>
                    </span>
                  </div>
                  <div className="quickstart-commands">
                    <CopyCommand
                      label="1. Install engine dependencies"
                      command="uv --directory engine sync --extra api"
                    />
                    <CopyCommand
                      label="2. Check Python, Git, and Docker/Podman"
                      command="uv --directory engine run bugrewind doctor"
                    />
                    <CopyCommand
                      label="3. Read-only history scan"
                      command='uv --directory engine run bugrewind history scan ".." --max-commits 20'
                      hint='Tests on BugRewind itself. For another repo, pass its full quoted path (must contain a .git folder).'
                    />
                    <CopyCommand
                      label="4. Start loopback API server"
                      command="uv --directory engine run bugrewind serve --host 127.0.0.1"
                      hint="Copy the printed session token into the form above."
                    />
                    <CopyCommand
                      label="5. Run web UI locally (second terminal)"
                      command={"npm ci\nnpm --workspace apps/web run dev"}
                      hint="Open http://localhost:5173/#/settings to connect without CORS rejection."
                    />
                  </div>
                </section>

                <section className="section">
                  <div className="section-header">
                    <h2 className="section-title">Appearance</h2>
                  </div>
                  <div className="btn-row">
                    <button
                      type="button"
                      className={`btn${theme === "light" ? " btn-primary" : ""}`}
                      onClick={() => setTheme("light")}
                    >
                      Light theme (default)
                    </button>
                    <button
                      type="button"
                      className={`btn${theme === "dark" ? " btn-primary" : ""}`}
                      onClick={() => setTheme("dark")}
                    >
                      Dark theme (neutral graphite)
                    </button>
                  </div>
                </section>
              </div>
            </>
          )}

          {activeTab === "docs" && <DocsView onNavigate={navigate} />}

          {activeTab === "contact" && <ContactView />}

          {activeTab === "product" && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">About BugRewind</h1>
                </div>
                <span className="page-context">MIT License · Local-first</span>
              </div>
              <div className="workspace-body" style={{ maxWidth: "960px" }}>
                <div className="overview-hero">
                  <h2 className="overview-headline">
                    Investigate bugs across the history of software.
                  </h2>
                  <p className="overview-lead">
                    BugRewind is an open-source, local-first software archaeology and retrospective
                    defect detection laboratory. It reconstructs historical defects, replays
                    regression tests against earlier revisions under isolated containers, and
                    records evidence-backed detectability timelines.
                  </p>
                  <div className="btn-row">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => navigate("overview")}
                    >
                      Open observatory
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => navigate("matrix")}
                    >
                      View detectability matrix
                    </button>
                    <a
                      className="btn"
                      href="https://github.com/adityadivine/BugRewind"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ textDecoration: "none" }}
                    >
                      GitHub repository
                    </a>
                  </div>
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
                      Executes untrusted tests only inside hardened Docker or Podman containers
                      (non-root UID 65534, read-only workspace, no network) after explicit human
                      approval of an immutable plan.
                    </p>
                  </div>
                  <div className="overview-col">
                    <h3>Epistemic discipline</h3>
                    <p>
                      Distinguishes retrospective detectability from historical foreseeability,
                      leaves untested matrix cells uninterpolated, and preserves unknown discovery
                      dates explicitly.
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
          <footer className="workspace-footer">
            <span>BugRewind · MIT License · Aditya Raj</span>
            <nav className="workspace-footer-links" aria-label="Author and repository links">
              <a
                href="https://www.linkedin.com/in/adityadivine/"
                target="_blank"
                rel="noopener noreferrer"
              >
                LinkedIn
              </a>
              <a
                href="https://github.com/adityadivine"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub
              </a>
              <a href="mailto:aditya.swe.work@gmail.com">
                Email
              </a>
            </nav>
          </footer>
        </main>
      </div>
      )}
    </div>
  );
}
