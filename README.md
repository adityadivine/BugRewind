# BugRewind

Rewind history. Rediscover bugs. Rethink detection.

BugRewind is a local-first, open-source software archaeology lab that rewinds Git history, replays regression tests inside isolated offline Docker containers, and measures how much earlier bugs could have been detected. It includes cutoff-filtered evidence search, optional in-browser AI (`SmolLM2-135M`), and optional local Ollama + LangGraph synthesis with zero paid APIs.

**[Open the live web app](https://adityadivine.github.io/BugRewind/)**

https://github.com/user-attachments/assets/517c5a34-5adb-43c2-845c-0abcb714d8d6

[Download the 44-second trailer](https://raw.githubusercontent.com/adityadivine/BugRewind/main/docs/media/bugrewind.mp4) · [Captions](promo/Silent.srt) · [Animation source](promo/README.md)

## Why BugRewind?

When a bug is finally fixed, developers write a regression test to stop it from coming back. BugRewind asks a simpler question: **what if that test had existed earlier?**

- Was the bug already failing weeks or months before anyone fixed it?
- Could older versions of your code even run the test without missing APIs or packages?
- What facts come from real container runs versus unknown historical dates?

BugRewind answers these questions with real experiments and never guesses missing dates or untested results.

## Quickstart

### Option A: Try it in your browser (no install)

1. Open **[adityadivine.github.io/BugRewind](https://adityadivine.github.io/BugRewind/)**.
2. Click **Try interactive demo** to explore a preloaded sample project (`acme/auth-core`).
3. Click any cell in the **Detectability matrix** to read its evidence record.
4. Check **Detection debt**, **Lifecycle timeline**, and **AI assistant** (works offline with zero downloads).

### Option B: Analyze your own Git repository locally (with Docker)

**Prerequisites:** Git, Python 3.12+ with [`uv`](https://docs.astral.sh/uv/), Node.js 22+, and Docker Desktop running.

**1. Clone and install**

```powershell
git clone https://github.com/adityadivine/BugRewind.git
cd BugRewind
uv --directory engine sync --extra api
npm ci
```

**2. Verify your environment**

```powershell
uv --directory engine run bugrewind doctor
```

Make sure `Isolation ready: YES` appears (if not, start Docker Desktop and re-run).

**3. Pull a base container image (one time)**

```powershell
docker pull python:3.12-slim
docker pull node:20-alpine
```

**4. Start the local engine (Terminal 1)**

```powershell
uv --directory engine run bugrewind serve --host 127.0.0.1
```

Copy the printed ephemeral session token.

**5. Start the web UI (Terminal 2)**

```powershell
npm --workspace apps/web run dev
```

Open **`http://localhost:5173/#/settings`**.

**6. Connect, scan, and run your first bug rewind**

1. Paste the session token and click **Connect local engine**.
2. Enter the **full quoted path** to any local repository containing a `.git` folder and click **Scan local repository**.
3. In the scanned commits table, click **Analyze bug** on a `fix:` commit so BugRewind discovers its regression test file.
4. Click **Open `<repo>` in Observatory**, then open **Transplantation lab**.
5. Pick your analyzed test, check the explicit human review box, and click **Sweep all 5 revisions in Docker** (runs 5 evenly spaced commits from oldest scanned commit to `HEAD`).
6. Check **Detectability matrix**, **Defects and tests**, **Detection debt**, and **Lifecycle timeline** to see your live results.

## What Each Page Does

| Page | Purpose |
|---|---|
| **Observatory** | Overview of your active repository, sample counts, matrix preview, and candidate fix commits. |
| **Detectability matrix** | Grid comparing each bug's regression test across 5 evenly spaced commits (oldest to newest). Click any cell to inspect its captured evidence. |
| **Defects and tests** | Full list of candidate fix commits, discovered test files, repair dates, and dynamic explanations when a value is `UNKNOWN`. |
| **Lifecycle timeline** | Chronological history distinguishing candidate bug introductions, fix commits, and unknown discovery dates. |
| **Detection debt** | Observed span (in days) between the earliest failing tested commit and the fix commit. |
| **Transplantation lab** | Human-approved runner to preview SHA-256 experiment plans, run any custom commit SHA or tag, or sweep all 5 sampled revisions in offline Docker. |
| **Reports and library** | Export investigations as **JSON** (full save/restore), **CSV** (spreadsheets), **Markdown** (GitHub/README), or safe **HTML** (printable). |
| **AI assistant** | Cutoff-filtered historical search that blocks future spoilers, optional in-browser **SmolLM2-135M**, and optional local **Ollama + LangGraph** synthesis. |
| **Cross-repository** | Compare coverage and defect counts across multiple scanned or imported repositories. |
| **Engine and settings** | Connect the loopback engine, scan local repos, analyze commits, monitor/cancel jobs, and switch themes (`Ctrl+B`). |

## Understanding Results & Troubleshooting

| Outcome | What it means |
|---|---|
| **Passed** | The test ran inside Docker and passed. If every column says **Passed**, those commits were likely already fixed (newer than the fix). Re-scan or enter an older commit code in **Transplantation lab**. |
| **Defect detected** | The test ran and reproduced the bug's matching failure in an older version. |
| **API incompatible** | The older version did not have the API or feature the test expects yet. |
| **Untested** | Not run in Docker yet. BugRewind never guesses or fills in untested cells. |
| **UNKNOWN** | Insufficient evidence (no failing commit yet, setup error, or undocumented human discovery date). |
| **IMPORT_FAILURE** | The offline container was missing the repo's installed packages (`node_modules` or Python deps). |

### Fixing `IMPORT_FAILURE` (repos with external packages)

BugRewind runs containers with `--network=none` by design, so default images (`node:20-alpine`, `python:3.12-slim`) do not include your project's dependencies. Build a one-time local image with packages pre-installed, then enter its tag in **Container image** inside **Transplantation lab**.

For a **Node.js** repo (works for both ESM `import` and CommonJS `require` because packages install into `/node_modules`):

```powershell
cd "C:\full\path\to\your-repo"
@'
FROM node:20-alpine
WORKDIR /
COPY package*.json ./
RUN npm ci
'@ | Set-Content -Encoding utf8 Dockerfile.bugrewind
docker build -f Dockerfile.bugrewind -t your-repo-test:local .
```

*(If your test imports packages from a subfolder like `backend/`, use `COPY backend/package*.json ./`.)*

For a **Python** repo:

```powershell
cd "C:\full\path\to\your-repo"
@'
FROM python:3.12-slim
WORKDIR /deps
COPY requirements*.txt ./
RUN pip install --no-cache-dir pytest && pip install --no-cache-dir -r requirements.txt
'@ | Set-Content -Encoding utf8 Dockerfile.bugrewind
docker build -f Dockerfile.bugrewind -t your-repo-test:local .
```

Transplantation lab also generates this exact copyable command for you automatically whenever `IMPORT_FAILURE` occurs, using the resolved path of your scanned repository.

## Optional AI Features (Zero Paid APIs)

BugRewind works 100% without AI. If you want summaries, there are three options:

1. **Instant offline search (0 MB):** Fast keyword search filtered strictly by your chosen cutoff date so future evidence can never leak backwards into history.
2. **In-browser `SmolLM2-135M` (~100 MB, opt-in):** Runs completely inside your browser via Transformers.js. Cached once, nothing is uploaded, zero bytes downloaded until you click **Load SmolLM2-135M**.
3. **Local Ollama + LangGraph:** When running `bugrewind serve`, connect local Ollama models for grounded synthesis with SQLite FTS5 retrieval and citation validation.

All AI output is clearly labeled `AI_INTERPRETATION`. AI can never invent dates, fabricate test results, or approve Docker runs.

## Security & Scientific Honesty

- **Read-only repository inspection:** BugRewind never modifies your repository or working tree.
- **Hardened offline containers:** External code executes only inside Docker/Podman with `--network=none`, `--read-only` root, non-root user (`65534:65534`), dropped capabilities, CPU/memory limits, and timeouts. No host-execution fallback.
- **Explicit human approval:** Every experiment requires checking the approval box before running.
- **Loopback-only local API:** Binds strictly to `127.0.0.1` with ephemeral in-memory bearer tokens and origin checks. No arbitrary shell endpoints.
- **Zero fabricated history:** Unknown discovery dates, untested cells, and non-matching errors are always reported honestly.

## Project Documentation

| File | Description |
|---|---|
| [`SECURITY.md`](SECURITY.md) | Security model, isolation invariants, and reporting |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | How to contribute and run local checks |
| [`PROGRESS.md`](PROGRESS.md) | Milestone history and completed work |
| [`PLAN.md`](PLAN.md) | Architecture and technical design |
| [`RESEARCH.md`](RESEARCH.md) | Prior art and methodology notes |
| [`CHANGELOG.md`](CHANGELOG.md) | Release history |

## License

MIT License. Copyright (c) Aditya Raj.

## Author

Aditya Raj · [GitHub](https://github.com/adityadivine) · [LinkedIn](https://www.linkedin.com/in/adityadivine/) · [Email](mailto:aditya.swe.work@gmail.com)
