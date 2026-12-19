import { useState } from 'react';
import { PyEditor, PyOutput, PyStatusLine } from '../components/Python';
import { resetPythonSession, runPython, type PyRun } from '../lib/python/client';
import { getTables } from '../lib/sqlEngine';

const EXAMPLES: { label: string; code: string }[] = [
  {
    label: 'Healthcare: charges by visit type',
    code: "import pandas as pd\n\nenc = pd.read_csv('encounters.csv')\nenc.groupby('encounter_type')['total_charge'].agg(['count', 'mean', 'median']).round(2)",
  },
  {
    label: 'Finance: monthly spend plot',
    code: "import pandas as pd\nimport matplotlib.pyplot as plt\n\ntx = pd.read_csv('transactions.csv', parse_dates=['txn_date'])\nspend = tx[tx['amount'] < 0].set_index('txn_date')['amount'].resample('MS').sum().abs()\nspend.plot(title='Monthly card spend ($)')\nplt.show()",
  },
  {
    label: 'Product: SQL from Python',
    code: "import sqlite3\nimport pandas as pd\n\ncon = sqlite3.connect('academy.db')\npd.read_sql_query(\"SELECT device, COUNT(*) AS users FROM users GROUP BY device ORDER BY users DESC\", con)",
  },
  { label: 'List the practice files', code: "import os\nsorted(os.listdir('.'))" },
];

export function PythonSandbox() {
  const [code, setCode] = useState(EXAMPLES[0].code);
  const [out, setOut] = useState<PyRun | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    try {
      setOut(await runPython(code, true));
    } catch (e) {
      setOut({ stdout: '', display: null, error: (e as Error).message, figures: [] });
    }
    setBusy(false);
  }

  return (
    <div className="page">
      <header className="page-head">
        <h1>Python sandbox</h1>
        <p className="muted">
          Python 3 with pandas, NumPy, matplotlib, seaborn, SciPy, statsmodels and scikit-learn, running entirely in your browser. Variables persist between runs, like a notebook. The last line's value is displayed, and plots appear below.
        </p>
      </header>
      <div className="row gap wrap">
        {EXAMPLES.map((e) => <button key={e.label} className="pill" onClick={() => setCode(e.code)}>{e.label}</button>)}
      </div>
      <div className="card">
        <PyEditor value={code} onChange={setCode} onRun={run} rows={10} />
        <div className="row gap">
          <button className="btn primary" onClick={run} disabled={busy}>▶ Run (Ctrl+Enter)</button>
          <button className="btn ghost" onClick={async () => { await resetPythonSession(); setOut(null); }} disabled={busy}>Clear variables</button>
          <PyStatusLine busy={busy} />
        </div>
        <p className="small muted">Files in the working folder: {getTables().map((t) => `${t.name}.csv`).join(', ')}, and <code>academy.db</code> (SQLite, same tables).</p>
        {out && <PyOutput out={out} />}
      </div>
    </div>
  );
}
