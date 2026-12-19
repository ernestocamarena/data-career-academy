/// <reference lib="webworker" />
// Runs Pyodide off the main thread so long computations never freeze the page.
import academySrc from './academy.py?raw';

type PyodideAPI = {
  runPython: (code: string) => unknown;
  loadPackage: (names: string | string[], opts?: { messageCallback?: (m: string) => void; errorCallback?: (m: string) => void }) => Promise<unknown>;
  loadPackagesFromImports: (code: string, opts?: { messageCallback?: (m: string) => void; errorCallback?: (m: string) => void }) => Promise<unknown>;
  FS: { writeFile: (path: string, data: string | Uint8Array) => void; mkdirTree: (p: string) => void };
  globals: { get: (name: string) => (...args: unknown[]) => unknown };
};

export type WorkerIn =
  | { type: 'init'; baseUrl: string; files: Record<string, string | Uint8Array> }
  | { type: 'run'; id: number; code: string; session: boolean }
  | { type: 'grade'; id: number; code: string; solution: string; resultVar: string; check: string; tolerance: number; orderMatters: boolean }
  | { type: 'reset' };

export type WorkerOut =
  | { type: 'status'; message: string }
  | { type: 'ready' }
  | { type: 'init-error'; message: string }
  | { type: 'executing'; id: number }
  | { type: 'result'; id: number; json: string }
  | { type: 'error'; id: number; message: string };

const ctx = self as unknown as DedicatedWorkerGlobalScope;
const post = (m: WorkerOut) => ctx.postMessage(m);

let py: PyodideAPI | null = null;
let baseUrl = '';
const SEABORN_WHEEL = 'seaborn-0.13.2-py3-none-any.whl';
let seabornLoaded = false;

async function ensurePackages(code: string) {
  if (!py) throw new Error('Python not loaded');
  const cb = { messageCallback: (m: string) => { if (/^Loading/.test(m)) post({ type: 'status', message: m }); }, errorCallback: () => {} };
  await py.loadPackagesFromImports(code, cb);
  if (!seabornLoaded && /^\s*(import|from)\s+seaborn\b/m.test(code)) {
    post({ type: 'status', message: 'Loading seaborn' });
    await py.loadPackage(['matplotlib', 'scipy', 'pandas'], cb);
    await py.loadPackage(baseUrl + 'pyodide/' + SEABORN_WHEEL, cb);
    seabornLoaded = true;
  }
}

async function init(msg: Extract<WorkerIn, { type: 'init' }>) {
  baseUrl = msg.baseUrl;
  post({ type: 'status', message: 'Starting Python' });
  const mod = (await import(/* @vite-ignore */ baseUrl + 'pyodide/pyodide.mjs')) as { loadPyodide: (o: { indexURL: string }) => Promise<PyodideAPI> };
  py = await mod.loadPyodide({ indexURL: baseUrl + 'pyodide/' });
  for (const [name, data] of Object.entries(msg.files)) py.FS.writeFile('/home/pyodide/' + name, data);
  post({ type: 'status', message: 'Loading pandas' });
  await py.loadPackage(['numpy', 'pandas', 'matplotlib']);
  // Helpers (run_cell, grade, reset_session) live in the interpreter's globals.
  // Learner code runs in its own namespaces, so it never sees them.
  py.runPython(academySrc + '\nimport os\nos.chdir("/home/pyodide")\n');
  post({ type: 'ready' });
}

ctx.onmessage = async (e: MessageEvent<WorkerIn>) => {
  const msg = e.data;
  if (msg.type === 'init') {
    try {
      await init(msg);
    } catch (err) {
      post({ type: 'init-error', message: (err as Error).message });
    }
    return;
  }
  if (!py) return;
  if (msg.type === 'reset') {
    py.runPython('reset_session()');
    return;
  }
  try {
    if (msg.type === 'run') {
      await ensurePackages(msg.code);
      post({ type: 'executing', id: msg.id });
      const fn = py.globals.get('run_cell');
      post({ type: 'result', id: msg.id, json: fn(msg.code, msg.session) as string });
    } else if (msg.type === 'grade') {
      await ensurePackages(msg.code + '\n' + msg.solution + '\n' + msg.check);
      post({ type: 'executing', id: msg.id });
      const fn = py.globals.get('grade');
      post({ type: 'result', id: msg.id, json: fn(msg.code, msg.solution, msg.resultVar, msg.check, msg.tolerance, msg.orderMatters) as string });
    }
  } catch (err) {
    post({ type: 'error', id: msg.id, message: (err as Error).message });
  }
};
