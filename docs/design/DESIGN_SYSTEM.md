# BugRewind Design System (UI01)

## Tokens (`apps/web/src/styles/tokens.css`)
- **Surfaces**: `--bg`, `--surface`, `--surface-alt`, `--surface-hover`
- **Text**: `--text`, `--text-secondary`, `--muted`
- **Borders**: `--border`, `--border-strong`
- **Accent**: `--accent`, `--accent-soft`, `--accent-fg`
- **Semantic**: `--pass`, `--fail`, `--warn`, `--unknown` (with matching subtle `-bg` tints)
- **Spacing**: `4px` base scale (`0.25rem`, `0.5rem`, `0.75rem`, `1rem`, `1.25rem`, `1.5rem`, `2rem`)
- **Radius**: `4px` (badges/inputs), `6px` (buttons/nav items), `8px` (panels/tables)
- **Elevation**: Hairline borders for static surfaces; subtle shadow only on sticky bars, dialogs, and command palette.

## Core Reusable Primitives
- Top navigation bar (landing mode vs. workspace mode)
- Left sidebar workspace navigation (collapsible on mobile via drawer)
- Contextual Evidence Inspector side pane
- Detectability Matrix table with sticky row/column headers and keyboard focus
- Semantic Status Pill (always pairs icon/color with explicit text label)
- Hairline Metric Strip (compact analytical strip, never oversized marketing cards)
