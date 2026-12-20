import initSqlJs from 'sql.js';
import { writeFileSync } from 'node:fs';
const root = process.argv[2];
const { buildDatasets } = await import(root + '/src/data/datasets.ts');
const { tracks } = await import(root + '/src/content/curriculum.ts');
const SQL = await initSqlJs({ useOldExtensionFunctions: false } as never);
const db = new SQL.Database();
for (const t of buildDatasets()) {
  db.run(`CREATE TABLE ${t.name} (${t.columns.map((c: any) => `${c.name} ${c.type}`).join(', ')})`);
  const st = db.prepare(`INSERT INTO ${t.name} VALUES (${t.columns.map(() => '?').join(',')})`);
  for (const r of t.rows) st.run(r as never); st.free();
}
const out: any[] = [];
for (const tr of tracks) for (const m of tr.modules) for (const l of m.lessons) {
  const conv = (q: any) => {
    const a: any = { id: q.id, type: q.type };
    if (q.type === 'mcq') { a.n = q.choices.length; a.answer = q.answer; }
    if (q.type === 'multi') { a.n = q.choices.length; a.answers = q.answers; }
    if (q.type === 'numeric') a.value = String(q.answer);
    if (q.type === 'text') a.value = q.accept[0];
    if (q.type === 'computed') a.value = String(db.exec(q.query)[0].values[0][0]);
    if (q.type === 'sql' || q.type === 'python') a.value = q.solution;
    return a;
  };
  out.push({ id: l.id, track: tr.id, widgets: l.widgets ?? [], downloads: l.downloads ?? [], timed: !!l.timedMinutes, practice: l.practice.map(conv), quiz: l.quiz.map(conv) });
}
writeFileSync(process.argv[3], JSON.stringify(out));
console.log(out.length, 'lessons', out.reduce((s, l) => s + l.practice.length + l.quiz.length, 0), 'questions');
