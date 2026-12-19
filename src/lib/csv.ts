import { getTables } from './sqlEngine';
import { tableToCsv } from './tableCsv';

/** Download a practice table as CSV (opens directly in Excel). NULLs become empty cells. */
export function downloadTableCsv(name: string) {
  const t = getTables().find((x) => x.name === name);
  if (!t) return;
  const blob = new Blob(['\ufeff' + tableToCsv(t, '\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${name}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}
