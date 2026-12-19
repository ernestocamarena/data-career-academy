import { getTables } from './sqlEngine';

function cell(v: string | number | null): string {
  if (v === null) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Download a practice table as CSV (opens directly in Excel). NULLs become empty cells. */
export function downloadTableCsv(name: string) {
  const t = getTables().find((x) => x.name === name);
  if (!t) return;
  const lines = [t.columns.map((c) => c.name).join(','), ...t.rows.map((r) => r.map(cell).join(','))];
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${name}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}
