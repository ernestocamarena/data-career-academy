// Downloads the official Pyodide release and copies only the files the site needs
// into public/pyodide/ (git-ignored). Safe to re-run: it exits early when the
// files are already present. Used locally and in the GitHub Pages workflow.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const PYODIDE_VERSION = '314.0.8';
const OUT = join(import.meta.dirname, '..', 'public', 'pyodide');
const MARKER = join(OUT, `.version-${PYODIDE_VERSION}`);

// Libraries the lessons use; their dependencies are resolved from the lock file.
const PACKAGES = ['numpy', 'pandas', 'matplotlib', 'scipy', 'statsmodels', 'scikit-learn', 'micropip'];
const CORE = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];
// seaborn is pure Python and not part of the Pyodide distribution.
const EXTRA_WHEELS = [
  {
    url: 'https://files.pythonhosted.org/packages/83/11/00d3c3dfc25ad54e731d91449895a79e4bf2384dc3ac01809010ba88f6d5/seaborn-0.13.2-py3-none-any.whl',
    file: 'seaborn-0.13.2-py3-none-any.whl',
    sha256: '636f8336facf092165e27924f223d3c62ca560b1f2bb5dff7ab7fad265361987',
  },
];

if (existsSync(MARKER)) {
  console.log(`Pyodide ${PYODIDE_VERSION} already in public/pyodide`);
  process.exit(0);
}

const tmp = mkdtempSync(join(tmpdir(), 'pyodide-'));
try {
  const tarball = join(tmp, 'pyodide.tar.bz2');
  const url = `https://github.com/pyodide/pyodide/releases/download/${PYODIDE_VERSION}/pyodide-${PYODIDE_VERSION}.tar.bz2`;
  console.log(`Downloading ${url}`);
  execFileSync('curl', ['-fsSL', '--retry', '4', '-o', tarball, url], { stdio: 'inherit' });

  execFileSync('tar', ['-xjf', tarball, '-C', tmp, 'pyodide/pyodide-lock.json']);
  const lock = JSON.parse(readFileSync(join(tmp, 'pyodide', 'pyodide-lock.json'), 'utf8')).packages;
  const seen = new Set();
  const visit = (name) => {
    const key = name.toLowerCase();
    if (seen.has(key)) return;
    if (!lock[key]) throw new Error(`Package ${key} not in pyodide-lock.json`);
    seen.add(key);
    for (const dep of lock[key].depends ?? []) visit(dep);
  };
  PACKAGES.forEach(visit);
  const files = [...CORE, ...[...seen].map((k) => lock[k].file_name)];
  execFileSync('tar', ['-xjf', tarball, '-C', tmp, ...files.map((f) => `pyodide/${f}`)]);

  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  for (const f of files) copyFileSync(join(tmp, 'pyodide', f), join(OUT, f));

  for (const w of EXTRA_WHEELS) {
    const dest = join(OUT, w.file);
    execFileSync('curl', ['-fsSL', '--retry', '4', '-o', dest, w.url], { stdio: 'inherit' });
    const hash = createHash('sha256').update(readFileSync(dest)).digest('hex');
    if (hash !== w.sha256) throw new Error(`Checksum mismatch for ${w.file}`);
  }
  writeFileSync(MARKER, new Date().toISOString());
  console.log(`Pyodide ${PYODIDE_VERSION}: ${files.length + EXTRA_WHEELS.length} files in public/pyodide (${[...seen].sort().join(', ')})`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
