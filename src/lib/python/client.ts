// Main-thread API for in-browser Python. One shared worker, started on first use.
import { useSyncExternalStore } from 'react';
import { getTables, getDatabaseBytes } from '../sqlEngine';
import { tableToCsv } from '../tableCsv';
import type { WorkerIn, WorkerOut } from './worker';

export interface PyTable { kind: 'table'; columns: string[]; rows: (string | number | null)[][]; shape: [number, number] }
export type PyDisplay = PyTable | { kind: 'text'; text: string } | null;
export interface PyRun { stdout: string; display: PyDisplay; error: string | null; figures: string[] }
export interface PyGrade { correct: boolean; message: string | null; run: PyRun; expected: PyDisplay }

/** Seconds a single run may take (after packages load) before Python is restarted. */
const TIME_LIMIT = 20;

type Status = { state: 'idle' | 'loading' | 'ready' | 'error'; message: string };
let status: Status = { state: 'idle', message: '' };
const listeners = new Set<() => void>();
function setStatus(s: Status) {
  status = s;
  listeners.forEach((l) => l());
}
export function usePythonStatus(): Status {
  return useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => status);
}

let worker: Worker | null = null;
let ready: Promise<void> | null = null;
let nextId = 1;
const pending = new Map<number, { resolve: (json: string) => void; reject: (e: Error) => void; timer?: number }>();

function baseUrl(): string {
  return new URL('.', document.baseURI).href;
}

/** Files available to learners' code: one CSV per practice table, plus the SQLite database. */
async function dataFiles(): Promise<Record<string, string | Uint8Array>> {
  const files: Record<string, string | Uint8Array> = {};
  for (const t of getTables()) files[`${t.name}.csv`] = tableToCsv(t);
  files['academy.db'] = new Uint8Array(await getDatabaseBytes());
  return files;
}

function start(): Promise<void> {
  if (ready) return ready;
  setStatus({ state: 'loading', message: 'Starting Python' });
  const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  worker = w;
  ready = new Promise<void>((resolve, reject) => {
    w.onmessage = (e: MessageEvent<WorkerOut>) => {
      const m = e.data;
      if (m.type === 'status') setStatus({ state: status.state === 'ready' ? 'ready' : 'loading', message: m.message });
      else if (m.type === 'ready') {
        setStatus({ state: 'ready', message: '' });
        resolve();
      } else if (m.type === 'init-error') {
        setStatus({ state: 'error', message: m.message });
        ready = null;
        reject(new Error(`Python failed to start: ${m.message}`));
      } else if (m.type === 'executing') {
        const p = pending.get(m.id);
        if (p) p.timer = window.setTimeout(() => restart(m.id), TIME_LIMIT * 1000);
        setStatus({ state: 'ready', message: '' });
      } else if (m.type === 'result' || m.type === 'error') {
        const p = pending.get(m.id);
        if (!p) return;
        pending.delete(m.id);
        clearTimeout(p.timer);
        if (m.type === 'result') p.resolve(m.json);
        else p.reject(new Error(m.message));
      }
    };
    w.onerror = (e) => {
      setStatus({ state: 'error', message: e.message });
      ready = null;
      reject(new Error(e.message));
    };
  });
  dataFiles().then((files) => w.postMessage({ type: 'init', baseUrl: baseUrl(), files } satisfies WorkerIn));
  return ready;
}

/** Stop a runaway run: the only way to interrupt Python in a worker is to replace the worker. */
function restart(id: number) {
  worker?.terminate();
  worker = null;
  ready = null;
  setStatus({ state: 'idle', message: '' });
  for (const [pid, p] of pending) {
    clearTimeout(p.timer);
    p.reject(new Error(pid === id ? `Stopped: your code ran longer than ${TIME_LIMIT} seconds (an infinite loop?). Python was restarted, so variables were cleared.` : 'Python was restarted.'));
  }
  pending.clear();
}

async function call(msg: Omit<Extract<WorkerIn, { type: 'run' }>, 'id'> | Omit<Extract<WorkerIn, { type: 'grade' }>, 'id'>): Promise<string> {
  await start();
  const id = nextId++;
  return new Promise<string>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker!.postMessage({ ...msg, id } as WorkerIn);
  });
}

export function warmUpPython(): Promise<void> {
  return start();
}

/** Run code. With session=true, variables persist between runs (sandbox); otherwise each run is fresh. */
export async function runPython(code: string, session = false): Promise<PyRun> {
  return JSON.parse(await call({ type: 'run', code, session })) as PyRun;
}

export async function gradePython(code: string, opts: { solution: string; resultVar?: string; check?: string; tolerance?: number; orderMatters?: boolean }): Promise<PyGrade> {
  const json = await call({
    type: 'grade',
    code,
    solution: opts.solution,
    resultVar: opts.resultVar ?? 'result',
    check: opts.check ?? '',
    tolerance: opts.tolerance ?? 1e-6,
    orderMatters: opts.orderMatters ?? false,
  });
  return JSON.parse(json) as PyGrade;
}

export async function resetPythonSession() {
  if (!worker || status.state !== 'ready') return;
  worker.postMessage({ type: 'reset' } satisfies WorkerIn);
}
