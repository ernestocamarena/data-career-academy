import { useEffect, useState } from 'react';
import { ResultTable, SqlEditor } from '../components/SqlEditor';
import { getTables, resetSandbox, runSandbox, warmUp, type QueryResult } from '../lib/sqlEngine';

const EXAMPLES: { label: string; sql: string }[] = [
  { label: 'Healthcare: visits by type', sql: "SELECT encounter_type, COUNT(*) AS visits, ROUND(AVG(total_charge), 2) AS avg_charge\nFROM encounters\nGROUP BY encounter_type\nORDER BY visits DESC;" },
  { label: 'Finance: spend by category', sql: "SELECT category, ROUND(SUM(-amount), 2) AS spend\nFROM transactions\nWHERE amount < 0\nGROUP BY category\nORDER BY spend DESC;" },
  { label: 'Product: signups by month', sql: "SELECT substr(signup_date, 1, 7) AS month, COUNT(*) AS signups\nFROM users\nGROUP BY month\nORDER BY month;" },
  { label: 'List all tables', sql: "SELECT name FROM sqlite_master WHERE type = 'table';" },
];

export function Sandbox() {
  const [sql, setSql] = useState(EXAMPLES[0].sql);
  const [out, setOut] = useState<QueryResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    warmUp().then(() => setReady(true));
  }, []);

  async function run() {
    setErr(null);
    try {
      setOut(await runSandbox(sql));
    } catch (e) {
      setOut(null);
      setErr((e as Error).message);
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <h1>SQL sandbox</h1>
        <p className="muted">Free practice on all nine tables. You can even CREATE, INSERT or DELETE here; <em>Reset database</em> restores the original data. Lessons and quizzes always use a clean copy.</p>
      </header>
      <div className="row gap wrap">
        {EXAMPLES.map((e) => <button key={e.label} className="pill" onClick={() => setSql(e.sql)}>{e.label}</button>)}
      </div>
      <div className="card">
        <SqlEditor value={sql} onChange={setSql} onRun={run} rows={8} />
        <div className="row gap">
          <button className="btn primary" onClick={run} disabled={!ready}>{ready ? '▶ Run (Ctrl+Enter)' : 'Loading database…'}</button>
          <button className="btn ghost" onClick={async () => { await resetSandbox(); setOut(null); }}>Reset database</button>
          <span className="small muted">Tables: {getTables().map((t) => t.name).join(', ')}</span>
        </div>
        {err && <div className="sql-error">{err}</div>}
        {out && <ResultTable result={out} max={500} />}
      </div>
    </div>
  );
}
