import type { InvestigationBundle } from "./syntheticData";

/**
 * Neutralize spreadsheet formula injection by prefixing dangerous leading chars with `'`.
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function exportDetectabilityCsv(bundle: InvestigationBundle): string {
  const revs = bundle.repository.sampledRevisions;
  const header = ["regression_test", "defect_id", ...revs].map(sanitizeCsvCell).join(",");
  const rows = bundle.matrix.map((row) => {
    const cells = revs.map((rev) => sanitizeCsvCell(row.cells[rev]?.status ?? "UNTESTED"));
    return [sanitizeCsvCell(row.label), sanitizeCsvCell(row.defectId), ...cells].join(",");
  });
  return [header, ...rows].join("\n");
}

export function exportMarkdownReport(bundle: InvestigationBundle): string {
  const revs = bundle.repository.sampledRevisions;
  const lines: string[] = [
    `# BugRewind Investigation Report: ${bundle.title}`,
    "",
    `- **Investigation ID**: \`${bundle.investigation_id}\``,
    `- **Repository**: ${bundle.repository.name}`,
    `- **Source Mode**: \`${bundle.sourceKind}\``,
    `- **History Scope**: ${bundle.repository.historyScope}`,
    "",
    "## Detectability Matrix",
    "",
    `| Regression Test | ${revs.join(" | ")} |`,
    `|---|${revs.map(() => "---").join("|")}|`,
    ...bundle.matrix.map((row) => {
      const vals = revs.map((r) => row.cells[r]?.status ?? "UNTESTED");
      return `| ${row.label} | ${vals.join(" | ")} |`;
    }),
    "",
    "## Limitations",
    "",
    "- Untested cells are never interpolated.",
    "- Retrospective detectability does not establish historical foreseeability.",
    "- Missing discovery dates are explicitly recorded as UNKNOWN.",
  ];
  return lines.join("\n");
}

export function exportSafeHtmlReport(bundle: InvestigationBundle): string {
  const revs = bundle.repository.sampledRevisions;
  const ths = revs.map((r) => `<th>${escapeHtml(r)}</th>`).join("");
  const trs = bundle.matrix
    .map((row) => {
      const tds = revs
        .map((r) => `<td>${escapeHtml(row.cells[r]?.status ?? "UNTESTED")}</td>`)
        .join("");
      return `<tr><td>${escapeHtml(row.label)}</td>${tds}</tr>`;
    })
    .join("");
  return [
    "<!doctype html>",
    '<html lang="en"><head><meta charset="utf-8">',
    `<title>BugRewind Report — ${escapeHtml(bundle.title)}</title>`,
    "<style>body{font-family:system-ui,sans-serif;max-width:960px;margin:2rem auto;padding:0 1rem}table{border-collapse:collapse;width:100%}th,td{border:1px solid #cbd5e1;padding:.45rem .6rem;text-align:left}</style>",
    "</head><body>",
    `<h1>${escapeHtml(bundle.title)}</h1>`,
    `<p><strong>Repository:</strong> ${escapeHtml(bundle.repository.name)} (${escapeHtml(bundle.sourceKind)})</p>`,
    `<table><thead><tr><th>Regression Test</th>${ths}</tr></thead><tbody>${trs}</tbody></table>`,
    "<p><em>Untested cells are never interpolated. Retrospective detectability does not establish historical foreseeability.</em></p>",
    "</body></html>",
  ].join("\n");
}
