# Information Architecture (UI01)

## Mode 1: Editorial Landing View
Focused, concise product storytelling:
- Navigation: Wordmark, How it works, Methodology, GitHub (with animated cat), Theme toggle, `Open workspace` CTA.
- Hero: *"Investigate bugs across the history of software."* + live interactive synthetic product showcase (Timeline + Matrix preview + Evidence Inspector).
- Editorial sections: Defect archaeology, Test transplantation, Detectability analysis, Transparent methodology.
- Restrained footer with MIT license, GitHub (`https://github.com/adityadivine/BugRewind`), and author attribution (`aditya.swe.work@gmail.com`).

## Mode 2: Dedicated Engineering Workspace Shell
Full-width 3-zone desktop layout (responsive drawer on mobile):
- **Top bar**: Brand mark (returns to Landing), active repository / investigation context, quick search trigger (`Ctrl+K` hint), mode badge, theme toggle.
- **Left sidebar** (grouped by user goal):
  - *Workspace*: Observatory
  - *Analysis*: Defects & Tests, Detectability Matrix, Lifecycle Timeline, Detection Debt
  - *Experiments*: Transplantation Lab
  - *Research*: Cross-Repository, Reports & Library
  - *Assistant*: AI Assistant
  - *System*: Engine & Settings
- **Main workspace**: Full available width for dense analytical tables, matrices, and timelines.
- **Contextual Evidence Inspector**: Opens cleanly on matrix cell click without losing context.
