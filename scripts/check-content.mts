/**
 * Validates all lesson content: unique ids, valid answer indices, and that every SQL
 * solution / computed query runs on the practice database and returns a sensible result.
 * Run: npm run check        (add --verbose to print every result preview)
 */
import initSqlJs from 'sql.js';
import { buildDatasets } from '../src/data/datasets.ts';
import { tracks } from '../src/content/curriculum.ts';
import { WIDGET_IDS } from '../src/components/widgets/ids.ts';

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

for (const tr of tracks) for (const m of tr.modules) for (const l of m.lessons) {
  nLessons++;
  if (lids.has(l.id)) fail(`duplicate lesson id ${l.id}`);
  lids.add(l.id);
  if (l.quiz.length < 4) fail(`${l.id}: quiz has only ${l.quiz.length} questions`);
  for (const d of l.downloads ?? []) if (!tableNames.has(d)) fail(`${l.id}: unknown download table ${d}`);
  for (const w of l.widgets ?? []) if (!(WIDGET_IDS as readonly string[]).includes(w)) fail(`${l.id}: unknown widget id ${w}`);
  for (const q of [...l.practice, ...l.quiz]) {
    nQuestions++;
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
console.log(`\n${nLessons} lessons, ${nQuestions} questions checked. ${problems ? `${problems} problem(s).` : 'All good.'}`);
process.exit(problems ? 1 : 0);
