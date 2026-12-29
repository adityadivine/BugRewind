# Post-Redesign Critical Visual Audit (ui-fix01)

| Deficiency | Route | Severity | Remediation |
|---|---|---|---|
| Undersized typography (12–13px UI copy, small titles) | All routes | High | Raised body to `14.5–15px`, page titles to `28–30px`, section heads to `18–19px`, nav/table to `13.5–14px`, metadata to `12px`. |
| Duplicate navigation links inside Observatory | Observatory | High | Removed "Investigation Workspaces" card duplicating the sidebar. |
| Terminal commands dominating Observatory | Observatory | High | Moved `bugrewind doctor / history scan / serve` into **Engine & Settings**. |
| Weak Observatory analytical narrative | Observatory | High | Added interactive **Defect Landscape** strip across sampled revisions + **Defects Under Investigation** table. |
| Primitive Detectability Matrix & cryptic `API-` label | Detectability Matrix | High | Replaced `API-` with clear readable pills (`Pass`, `Defect Fail`, `Other Fail`, `API Missing`, `Untested`), added outcome filter chips, legend, and persistent side-by-side **Evidence Inspector**. |
| Flat surface differentiation in dark mode | All routes | Medium | Introduced 4 distinct layers: `#0b0d11` canvas, `#11141b` sidebar, `#161a22` primary surface, `#1d222c` raised surface. |
