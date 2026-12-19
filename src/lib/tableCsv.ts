import type { TableData } from '../data/datasets';

function cell(v: string | number | null): string {
  if (v === null) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV text for a practice table. NULLs become empty cells. (No browser or sql.js imports, so Node scripts can use it.) */
export function tableToCsv(t: TableData, newline = '\n'): string {
  return [t.columns.map((c) => c.name).join(','), ...t.rows.map((r) => r.map(cell).join(','))].join(newline) + newline;
}
