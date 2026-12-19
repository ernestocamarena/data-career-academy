import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getLesson } from '../content/curriculum';
import { getTables } from '../lib/sqlEngine';
import { downloadTableCsv } from '../lib/csv';
import { exportProgress, importProgress, resetProgress, setWeeklyGoal, useProgress } from '../lib/storage';

export function Datasets() {
  const tables = getTables();
  const domains = ['Healthcare', 'Finance', 'Product'] as const;
  return (
    <div className="page">
      <header className="page-head">
        <h1>Datasets</h1>
        <p className="muted">Synthetic but realistic data in your three target domains. All people and businesses are fictional. Arrows (→) mark foreign keys.</p>
      </header>
      {domains.map((d) => (
        <section key={d}>
          <h2>{d}</h2>
          <div className="track-grid">
            {tables.filter((t) => t.domain === d).map((t) => (
              <div key={t.name} className="card">
                <div className="row between"><h3 className="mono">{t.name}</h3><span className="small muted">{t.rows.length.toLocaleString()} rows · <button className="link" onClick={() => downloadTableCsv(t.name)}>CSV</button></span></div>
                <p className="small muted">{t.description}</p>
                <table className="mini schema">
                  <tbody>
                    {t.columns.map((c) => (
                      <tr key={c.name}><td className="mono">{c.name}</td><td className="muted small">{c.type}</td><td className="small">{c.note}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function Notes() {
  const p = useProgress();
  const notes = Object.entries(p.lessons).filter(([, l]) => l.reflection);
  return (
    <div className="page">
      <header className="page-head">
        <h1>My explanations</h1>
        <p className="muted">Your "explain it back" notes. Re-read them before interviews; they're your personal study guide.</p>
      </header>
      {notes.length === 0 && <div className="card muted">No explanations yet. You'll write one in each lesson's Wrap-up step.</div>}
      {notes.map(([id, l]) => {
        const ref = getLesson(id);
        return (
          <div key={id} className="card">
            <Link to={`/lesson/${id}`}><strong>{ref?.lesson.title ?? id}</strong></Link>
            <p className="small muted">{ref?.lesson.reflection}</p>
            <p className="note-text">{l.reflection}</p>
          </div>
        );
      })}
    </div>
  );
}

export function Settings() {
  const p = useProgress();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);

  function download() {
    const blob = new Blob([exportProgress()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `data-career-academy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="page">
      <header className="page-head"><h1>Settings & backup</h1></header>
      <section className="card">
        <h2>Weekly study goal</h2>
        <div className="row gap">
          <input type="number" min={1} max={60} className="text-answer narrow" value={p.settings.weeklyGoalHours} onChange={(e) => setWeeklyGoal(Math.max(1, Number(e.target.value) || 1))} />
          <span>hours per week</span>
        </div>
      </section>
      <section className="card">
        <h2>Backup</h2>
        <p className="small muted">Your progress lives in this browser's local storage. Clearing browser data erases it, so download a backup now and then (weekly is good).</p>
        <div className="row gap">
          <button className="btn primary" onClick={download}>Download backup</button>
          <button className="btn" onClick={() => fileRef.current?.click()}>Restore from backup…</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              importProgress(await f.text());
              setMsg('Backup restored.');
            } catch (err) {
              setMsg((err as Error).message);
            }
            e.target.value = '';
          }} />
        </div>
        {msg && <p className="small">{msg}</p>}
      </section>
      <section className="card danger">
        <h2>Reset</h2>
        <p className="small muted">Erase all progress, reviews and notes on this browser.</p>
        <button className="btn danger" onClick={() => { if (confirm('Erase ALL progress? Download a backup first if you might want it back.')) resetProgress(); }}>Reset all progress</button>
      </section>
    </div>
  );
}
