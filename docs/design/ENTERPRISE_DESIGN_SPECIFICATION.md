# BugRewind Enterprise Design Specification (Microsoft Fluent 2)

## Design Foundation
- **Primary Design Language**: Microsoft Fluent 2 (`https://fluent2.microsoft.design/`)
- **Secondary Reference**: Atlassian Design System (`https://atlassian.design/`) for issue investigation, data tables, and status workflows
- **Reference Products**: Azure DevOps, Visual Studio, GitHub Desktop, Jira, Windows 11 Settings

## Theme Polarity
- **Light mode is the PRIMARY default** for first-time visitors (unless saved preference or explicit OS dark preference is selected).
- **Dark mode uses genuinely neutral graphite surfaces** — zero purple, indigo, or blue undertones in any background or border.

### Light Theme Tokens (Fluent 2)
| Token | Value | Role |
|---|---|---|
| `--app-bg` | `#F5F5F5` | Top bar and sidebar frame |
| `--workspace-bg` | `#FFFFFF` | Primary workspace canvas |
| `--surface-secondary` | `#FAFAFA` | Toolbar, header row, detail pane |
| `--surface-hover` | `#F0F0F0` | Interactive row/button hover |
| `--surface-selected` | `#E8F2FC` | Selected row/cell/nav item |
| `--text-primary` | `#242424` | Primary foreground |
| `--text-secondary` | `#616161` | Secondary copy |
| `--text-tertiary` | `#707070` | Metadata |
| `--border-default` | `#D1D1D1` | Inputs, buttons, structural dividers |
| `--border-subtle` | `#E5E5E5` | Table rows, section hairlines |
| `--brand-primary` | `#0F6CBD` | Primary action, active focus, links |
| `--brand-hover` | `#115EA3` | Primary button hover |
| `--brand-pressed` | `#0C3B5E` | Primary button pressed |

### Dark Theme Tokens (Neutral Graphite)
| Token | Value | Role |
|---|---|---|
| `--app-bg` | `#1B1B1B` | Top bar and sidebar frame |
| `--workspace-bg` | `#202020` | Primary workspace canvas |
| `--sidebar-bg` | `#252525` | Navigation sidebar |
| `--surface-secondary` | `#292929` | Toolbar, header row, detail pane |
| `--surface-hover` | `#333333` | Interactive row/button hover |
| `--surface-selected` | `#383838` | Selected row/cell/nav item |
| `--text-primary` | `#F5F5F5` | Primary foreground |
| `--text-secondary` | `#C7C7C7` | Secondary copy |
| `--text-tertiary` | `#A6A6A6` | Metadata |
| `--border-default` | `#454545` | Inputs, buttons, structural dividers |
| `--border-subtle` | `#333333` | Table rows, section hairlines |
| `--brand-primary` | `#479EF5` | Primary action, active focus, links |

## Typography
- **Primary UI Font**: `"Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif`
- **Monospace**: `"Cascadia Code", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` (strictly for code, commit SHAs, IDs, and CLI commands)
- **Hierarchy**: Page title `26–28px` semibold · Section `18px` semibold · Subsection `15px` semibold · Body/Nav `14px` · Table `13.5px` · Metadata `12px`. Sentence case everywhere (no uppercase eyebrow headers).

## Component Rules
- **Corner Radius**: `4px` on buttons/inputs/controls; `0px` on data grid containers and split panels; `6px` on dialogs/menus.
- **Status Indicators**: Centralized `<StatusIndicator />` rendering a semantic 14px SVG icon + neutral text label (NO colored rectangular pills!).
- **Data Grids**: Flat full-width tables with subtle row separators, sticky header, hover highlight, and selected row tint — never wrapped inside rounded cards.
- **Command Bars**: Horizontal border-bottom toolbar with one primary button and subtle secondary actions.
- **Split Panels**: Master-detail layouts (`1fr` table/matrix + `340px` border-left details/evidence inspector).
- **Prohibited**: Purple/indigo dark backgrounds, colored status pills, gradients, glassmorphism, backdrop blur, decorative left/top colored borders, repetitive stat cards, marketing headlines inside workspaces.
