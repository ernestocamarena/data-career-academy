import { useState } from 'react';
import { runPython, usePythonStatus, type PyDisplay, type PyRun } from '../lib/python/client';
import { ResultTable, SqlEditor } from './SqlEditor';

const PY_PLACEHOLDER = 'Write Python here…   (Ctrl+Enter to run)';

export function PyEditor(props: { value: string; onChange: (v: string) => void; onRun?: () => void; disabled?: boolean; rows?: number }) {
  return <SqlEditor {...props} placeholder={PY_PLACEHOLDER} />;
}

export function PyValue({ value }: { value: PyDisplay }) {
  if (!value) return null;
  if (value.kind === 'text') return <pre className="py-out">{value.text}</pre>;
  const [r, c] = value.shape;
  return (
    <>
      <ResultTable result={{ columns: value.columns, values: value.rows }} max={50} />
      {r > value.rows.length && <p className="muted small">Showing the first {value.rows.length} of {r.toLocaleString()} rows × {c} columns.</p>}
    </>
  );
}

export function PyOutput({ out }: { out: PyRun }) {
  return (
    <div className="py-output">
      {out.stdout && <pre className="py-out">{out.stdout}</pre>}
      {out.error && <pre className="sql-error py-err">{out.error}</pre>}
      <PyValue value={out.display} />
      {out.figures.map((f, i) => <img key={i} className="py-fig" alt={`Plot ${i + 1}`} src={`data:image/png;base64,${f}`} />)}
    </div>
  );
}

/** Loading line shown while Python starts or loads a library (first use can take ~10–30 s). */
export function PyStatusLine({ busy }: { busy: boolean }) {
  const st = usePythonStatus();
  if (st.state === 'error') return <span className="small bad-text">Python could not start: {st.message}</span>;
  if (busy && st.state === 'loading') return <span className="small muted">{st.message}… (first run downloads Python, then it's cached)</span>;
  if (busy) return <span className="small muted">Running…</span>;
  return null;
}

/** A runnable, editable example inside a lesson body. */
export function PyCell({ code }: { code: string }) {
  const [src, setSrc] = useState(code);
  const [out, setOut] = useState<PyRun | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    try {
      setOut(await runPython(src));
    } catch (e) {
      setOut({ stdout: '', display: null, error: (e as Error).message, figures: [] });
    }
    setBusy(false);
  }

  return (
    <div className="py-cell">
      <PyEditor value={src} onChange={setSrc} onRun={run} rows={2} />
      <div className="row gap">
        <button className="btn ghost" onClick={run} disabled={busy}>▶ Run</button>
        {src !== code && <button className="btn ghost" onClick={() => { setSrc(code); setOut(null); }}>Reset code</button>}
        <PyStatusLine busy={busy} />
      </div>
      {out && <PyOutput out={out} />}
    </div>
  );
}
