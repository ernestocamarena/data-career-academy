import { downloadTableCsv } from '../lib/csv';

export function Downloads({ tables }: { tables: string[] }) {
  return (
    <section className="card">
      <div className="eyebrow">Practice files</div>
      <p className="small muted">Download, then open in Excel (double-click the file, or Data → From Text/CSV). Blank cells are missing values.</p>
      <div className="row gap wrap">
        {tables.map((t) => (
          <button key={t} className="btn" onClick={() => downloadTableCsv(t)}>⬇ {t}.csv</button>
        ))}
      </div>
    </section>
  );
}
