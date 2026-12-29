# BugRewind Design Direction (UI01)

## Visual Positioning
BugRewind is a **software archaeology and retrospective defect investigation laboratory** — not a generic AI dashboard or marketing template. Its design draws on the restraint of **Linear**, the typographic clarity of **Vercel**, the editorial rigor of **Stripe**, and the dense analytical craft of **GitHub** and **Sentry**.

## Anti-Patterns Strictly Excluded
- No purple/blue gradients, glowing orbs, floating particles, or gradient headings.
- No decorative colored top/left card borders or generic bento grids.
- No nested cards-inside-cards, random badges above every heading, or emoji icons.
- No fake statistics, testimonials, logos, or placeholder/mocked actions.

## Color System (Editorial Neutral + Single Restrained Cobalt Accent)
### Light Theme (default editorial option)
- Canvas: `#FAFAF9` · Surface: `#FFFFFF` · Surface Alt: `#F4F4F2`
- Text: `#18181B` · Secondary: `#52525B` · Muted: `#71717A`
- Border: `#E4E4E7` · Strong Border: `#D4D4D8`
- Accent (cobalt): `#1D4ED8`

### Dark Theme (default engineering instrument option)
- Canvas: `#101113` · Surface: `#151619` · Surface Alt: `#1C1D21`
- Text: `#F4F4F5` · Secondary: `#A1A1AA` · Muted: `#85858E`
- Border: `#292B30` · Strong Border: `#3A3C42`
- Accent (cobalt): `#60A5FA`

## Semantic Status Tokens
- `PASS`: green with text label `PASS`
- `MATCHING_REGRESSION_FAILURE`: crimson with text label `FAIL`
- `OTHER_ASSERTION_FAILURE` / `INCOMPATIBLE`: amber with text label `OTHER` / `API-`
- `UNTESTED` / `UNKNOWN`: neutral gray with text label `?`

## Typography
- Primary sans: `Inter, system-ui, sans-serif` (tight tracking `-0.025em` on headings).
- Monospace: `JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace` for commit SHAs, file paths, timestamps, metrics, and matrix cells.
- Tabular numerals (`font-variant-numeric: tabular-nums`) on all numeric tables and timelines.
