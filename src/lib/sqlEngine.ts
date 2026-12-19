import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { buildDatasets, type TableData } from '../data/datasets';

export interface QueryResult {
  columns: string[];
  values: (string | number | null | Uint8Array)[][];
}

let sqlPromise: Promise<SqlJsStatic> | null = null;
let baseBytes: Uint8Array | null = null;
let tables: TableData[] | null = null;
let sandboxDb: Database | null = null;

export function getTables(): TableData[] {
  if (!tables) tables = buildDatasets();
  return tables;
}

async function getSql(): Promise<SqlJsStatic> {
  if (!sqlPromise) sqlPromise = initSqlJs({ locateFile: () => wasmUrl, useOldExtensionFunctions: false } as Parameters<typeof initSqlJs>[0]);
  return sqlPromise;
}

async function getBaseBytes(): Promise<Uint8Array> {
  if (baseBytes) return baseBytes;
  const SQL = await getSql();
  const db = new SQL.Database();
  db.run('BEGIN');
  for (const t of getTables()) {
    db.run(`CREATE TABLE ${t.name} (${t.columns.map((c) => `${c.name} ${c.type}`).join(', ')})`);
    const stmt = db.prepare(`INSERT INTO ${t.name} VALUES (${t.columns.map(() => '?').join(',')})`);
    for (const row of t.rows) stmt.run(row);
    stmt.free();
  }
  db.run('COMMIT');
  baseBytes = db.export();
  db.close();
  return baseBytes;
}

/** The practice database as a SQLite file (used to give Python a copy). */
export async function getDatabaseBytes(): Promise<Uint8Array> {
  return getBaseBytes();
}

/** A fresh copy of the practice database (used for grading, so nothing a learner runs can corrupt it). */
async function freshDb(): Promise<Database> {
  const SQL = await getSql();
  return new SQL.Database(await getBaseBytes());
}

const MAX_ROWS = 5000;

function exec(db: Database, sql: string): QueryResult {
  const results = db.exec(sql);
  if (results.length === 0) return { columns: [], values: [] };
  const last = results[results.length - 1];
  return { columns: last.columns, values: last.values.slice(0, MAX_ROWS) };
}

/** Run read-only SQL on a fresh database copy. */
export async function runQuery(sql: string): Promise<QueryResult> {
  const db = await freshDb();
  try {
    return exec(db, sql);
  } finally {
    db.close();
  }
}

/** The sandbox keeps one persistent database so learners can CREATE/INSERT/UPDATE freely. */
export async function runSandbox(sql: string): Promise<QueryResult> {
  if (!sandboxDb) sandboxDb = await freshDb();
  return exec(sandboxDb, sql);
}

export async function resetSandbox() {
  sandboxDb?.close();
  sandboxDb = null;
}

export async function warmUp() {
  await getBaseBytes();
}

// ---------- grading ----------

function norm(v: unknown): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return (Math.round(v * 100) / 100).toFixed(2);
  const s = String(v).trim();
  const n = Number(s);
  if (s !== '' && !Number.isNaN(n)) return (Math.round(n * 100) / 100).toFixed(2);
  return s;
}

/** Cells equal after normalization, or both numeric and within 0.015 (absorbs round-early vs round-late differences). */
function rowsClose(x: string, y: string): boolean {
  if (x === y) return true;
  const xs = x.split('\u0001');
  const ys = y.split('\u0001');
  if (xs.length !== ys.length) return false;
  return xs.every((v, i) => {
    if (v === ys[i]) return true;
    const p = Number(v);
    const q = Number(ys[i]);
    return v !== 'NULL' && ys[i] !== 'NULL' && !Number.isNaN(p) && !Number.isNaN(q) && Math.abs(p - q) <= 0.015;
  });
}

export interface GradeResult {
  correct: boolean;
  message: string;
  actual?: QueryResult;
  expected?: QueryResult;
}

/** Compares results by values (column names don't matter, column order does). Rounds numbers to 2 dp. */
export async function gradeSql(user: string, solution: string, orderMatters = false): Promise<GradeResult> {
  if (!user.trim()) return { correct: false, message: 'Write a query first.' };
  let actual: QueryResult;
  try {
    actual = await runQuery(user);
  } catch (e) {
    return { correct: false, message: `SQL error: ${(e as Error).message}` };
  }
  const expected = await runQuery(solution);
  if (actual.columns.length !== expected.columns.length) {
    return { correct: false, actual, expected, message: `Your result has ${actual.columns.length} column(s); the expected result has ${expected.columns.length} (${expected.columns.join(', ')}).` };
  }
  if (actual.values.length !== expected.values.length) {
    return { correct: false, actual, expected, message: `Your result has ${actual.values.length} row(s); the expected result has ${expected.values.length}.` };
  }
  const a = actual.values.map((r) => r.map(norm).join('\u0001'));
  const b = expected.values.map((r) => r.map(norm).join('\u0001'));
  if (!orderMatters) {
    a.sort();
    b.sort();
  }
  const mismatch = a.findIndex((row, i) => !rowsClose(row, b[i]));
  if (mismatch === -1) return { correct: true, actual, expected, message: 'Correct! Your result matches.' };
  return {
    correct: false,
    actual,
    expected,
    message: orderMatters && [...a].sort().join() === [...b].sort().join()
      ? 'The right rows, but in the wrong order. Check your ORDER BY.'
      : 'Same shape as the expected result, but some values differ. Check your filters and calculations.',
  };
}
