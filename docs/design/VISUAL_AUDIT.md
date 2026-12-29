# Before-Redesign Visual Audit (UI01)

Audited live at `https://adityadivine.github.io/BugRewind/` (`1440×900`, dark & light modes):

1. **Header wrapped into 3 stacked rows (`~156px` tall)**: `BugRewind` brand sat alone on row 1, `Engine & Settings` wrapped onto an orphan nav row, and mode badge + theme toggle wrapped onto row 3.
2. **Two-tone nested box around animated GitHub cat**: Pure-black GIF background sat inside a lighter bordered rounded container.
3. **Inverted heading hierarchy**: Navbar brand used `<h1>`, while the main hero title used `<h2>`.
4. **Interactive vs. static ambiguity**: Clickable chips and non-interactive metadata badges shared identical bordered pill styling.
5. **Awkward Observatory card balance**: `DEFECTS: 3` sat inside an oversized box; left and right cards had uneven bottom padding.
6. **Low-contrast micro-labels in dark mode**: Eyebrow and metadata labels needed higher contrast against `#101113`/`#151619` surfaces.

All 6 issues are directly targeted in **UI02–UI04 (`feat/ui02-workspace-and-landing`)**.
