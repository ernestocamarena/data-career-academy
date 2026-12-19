/**
 * Validates all lesson content: unique ids, valid answer indices, and that every SQL
 * solution / computed query runs on the practice database and returns a sensible result.
 * Run: npm run check        (add --verbose to print every result preview)
 */
import initSqlJs from 'sql.js';
import { buildDatasets } from '../src/data/datasets.ts';
import { tracks } from '../src/content/curriculum.ts';
import { WIDGET_IDS } from '../src/components/widgets/ids.ts';
import { tableToCsv } from '../src/lib/tableCsv.ts';
import type { PythonQuestion } from '../src/types.ts';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const verbose = process.argv.includes('--verbose');
const SQL = await initSqlJs({ useOldExtensionFunctions: false } as never);
const db = new SQL.Database();
const tables = buildDatasets();
for (const t of tables) {
  db.run(`CREATE TABLE ${t.name} (${t.columns.map((c) => `${c.name} ${c.type}`).join(', ')})`);
  const st = db.prepare(`INSERT INTO ${t.name} VALUES (${t.columns.map(() => '?').join(',')})`);
  for (const r of t.rows) st.run(r as never);
  st.free();
}
const tableNames = new Set(tables.map((t) => t.name));

let problems = 0;
const fail = (msg: string) => { problems++; console.log('✗', msg); };
const qids = new Set<string>();
const lids = new Set<string>();
let nLessons = 0, nQuestions = 0;
const pyQuestions: PythonQuestion[] = [];
const pyCells: { lesson: string; code: string }[] = [];

for (const tr of tracks) for (const m of tr.modules) for (const l of m.lessons) {
  nLessons++;
  if (lids.has(l.id)) fail(`duplicate lesson id ${l.id}`);
  lids.add(l.id);
  if (l.quiz.length < 4) fail(`${l.id}: quiz has only ${l.quiz.length} questions`);
  for (const d of l.downloads ?? []) if (!tableNames.has(d)) fail(`${l.id}: unknown download table ${d}`);
  for (const w of l.widgets ?? []) if (!(WIDGET_IDS as readonly string[]).includes(w)) fail(`${l.id}: unknown widget id ${w}`);
  for (const m of l.body.matchAll(/```pyrun\n([\s\S]*?)```/g)) pyCells.push({ lesson: l.id, code: m[1] });
  for (const q of [...l.practice, ...l.quiz]) {
    nQuestions++;
    if (q.type === 'python') pyQuestions.push(q);
    if (qids.has(q.id)) fail(`duplicate question id ${q.id}`);
    qids.add(q.id);
    if (q.type === 'mcq' && (q.answer < 0 || q.answer >= q.choices.length)) fail(`${q.id}: answer index out of range`);
    if (q.type === 'multi' && q.answers.some((a) => a < 0 || a >= q.choices.length)) fail(`${q.id}: answers out of range`);
    if (q.type === 'sql') {
      try {
        const r = db.exec(q.solution);
        const rows = r[r.length - 1]?.values ?? [];
        if (rows.length === 0) fail(`${q.id}: solution returns 0 rows (a weak test: any empty query would pass)`);
        if (verbose) console.log(q.id.padEnd(14), String(rows.length).padStart(5), JSON.stringify(rows.slice(0, 3)).slice(0, 150));
      } catch (e) { fail(`${q.id}: SQL error ${(e as Error).message}`); }
    }
    if (q.type === 'computed') {
      try {
        const r = db.exec(q.query);
        const rows = r[r.length - 1]?.values ?? [];
        if (rows.length !== 1 || rows[0].length !== 1) fail(`${q.id}: computed query must return exactly 1 row × 1 column`);
        else if (rows[0][0] === null || Number.isNaN(Number(rows[0][0]))) fail(`${q.id}: computed value is not a number (${rows[0][0]})`);
        else if (verbose) console.log(q.id.padEnd(14), '=', rows[0][0]);
      } catch (e) { fail(`${q.id}: SQL error ${(e as Error).message}`); }
    }
  }
}
// ---- Python: run every model solution and runnable example in Pyodide ----
const pyDir = join(import.meta.dirname, '..', 'public', 'pyodide');
if (pyQuestions.length + pyCells.length > 0) {
  if (!existsSync(join(pyDir, 'pyodide.mjs'))) {
    fail('Python content found but public/pyodide is missing: run `node scripts/fetch-pyodide.mjs`');
  } else {
    const { loadPyodide } = await import(join(pyDir, 'pyodide.mjs'));
    const py = await loadPyodide({ indexURL: pyDir + '/' });
    await py.loadPackage(['numpy', 'pandas', 'matplotlib'], { messageCallback: () => {} });
    py.FS.mkdirTree('/home/pyodide');
    for (const t of tables) py.FS.writeFile(`/home/pyodide/${t.name}.csv`, tableToCsv(t));
    py.FS.writeFile('/home/pyodide/academy.db', db.export());
    py.runPython(readFileSync(join(import.meta.dirname, '..', 'src', 'lib', 'python', 'academy.py'), 'utf8') + '\nimport os\nos.chdir("/home/pyodide")');
    const seaborn = async (code: string) => {
      await py.loadPackagesFromImports(code, { messageCallback: () => {} });
      if (/^\s*(import|from)\s+seaborn\b/m.test(code)) await py.loadPackage(`file://${pyDir}/seaborn-0.13.2-py3-none-any.whl`, { messageCallback: () => {} }).catch(() => py.runPython(`import micropip`));
    };
    const grade = py.globals.get('grade');
    const runCell = py.globals.get('run_cell');
    for (const q of pyQuestions) {
      await seaborn(q.solution + '\n' + (q.check ?? '') + '\n' + (q.starter ?? ''));
      const args = [q.resultVar ?? 'result', q.check ?? '', q.tolerance ?? 1e-6, q.orderMatters ?? false];
      const self = JSON.parse(grade(q.solution, q.solution, ...args));
      if (!self.correct) fail(`${q.id}: model solution does not pass its own grading: ${self.message ?? ''} ${self.run.error ?? ''}`);
      const starter = JSON.parse(grade(q.starter ?? '', q.solution, ...args));
      if (starter.correct) fail(`${q.id}: the starter code already passes (weak test)`);
      if (verbose) {
        const e = self.expected;
        console.log(q.id.padEnd(14), e?.kind === 'table' ? `table ${e.shape.join('×')} ${JSON.stringify(e.rows.slice(0, 2)).slice(0, 120)}` : (e?.text ?? '(check only)').slice(0, 140));
      }
    }
    for (const c of pyCells) {
      await seaborn(c.code);
      const r = JSON.parse(runCell(c.code, false));
      if (r.error) fail(`${c.lesson}: runnable example fails: ${r.error.split('\n').pop()}`);
    }
    console.log(`Python: ${pyQuestions.length} questions and ${pyCells.length} runnable examples checked.`);
  }
}

console.log(`\n${nLessons} lessons, ${nQuestions} questions checked. ${problems ? `${problems} problem(s).` : 'All good.'}`);
process.exit(problems ? 1 : 0);
