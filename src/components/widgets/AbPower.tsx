import { useMemo, useState } from 'react';
import { Chart, COLORS, fmt, path } from './chart';
import { mulberry32, normCdf, normInv, randn } from './stats';
import { Choice, Slider, Stat, Toggle } from './ui';

/** Per-group sample size for a two-sided two-proportion z-test. */
function sampleSize(p1: number, p2: number, alpha: number, power: number) {
  const za = normInv(1 - alpha / 2), zb = normInv(power), pbar = (p1 + p2) / 2;
  const num = za * Math.sqrt(2 * pbar * (1 - pbar)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2));
  return { n: Math.ceil((num / (p2 - p1)) ** 2), za, zb, pbar };
}
function powerAt(n: number, p1: number, p2: number, alpha: number) {
  const za = normInv(1 - alpha / 2), pbar = (p1 + p2) / 2;
  return normCdf((Math.abs(p2 - p1) * Math.sqrt(n) - za * Math.sqrt(2 * pbar * (1 - pbar))) / Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)));
}

/** 500 A/A tests (no true difference), checked after each of 10 equal chunks. Returns cumulative "significant so far" rate per look. */
function peekSim(p: number, nPerGroup: number, alpha: number, seed: number, tests = 500, looks = 10) {
  const rng = mulberry32(seed);
  const chunk = Math.max(10, Math.round(nPerGroup / looks));
  const za = normInv(1 - alpha / 2);
  const draw = () => Math.max(0, Math.min(chunk, Math.round(chunk * p + Math.sqrt(chunk * p * (1 - p)) * randn(rng)))); // normal approx to Binomial(chunk, p)
  const firstSig = new Array(looks).fill(0);
  let finalSig = 0;
  for (let t = 0; t < tests; t++) {
    let a = 0, b = 0, stopped = false;
    for (let k = 1; k <= looks; k++) {
      a += draw(); b += draw();
      const n = chunk * k, pa = a / n, pb = b / n, pool = (a + b) / (2 * n);
      const z = pool > 0 && pool < 1 ? (pa - pb) / Math.sqrt(pool * (1 - pool) * (2 / n)) : 0;
      const sig = Math.abs(z) > za;
      if (sig && !stopped) { firstSig[k - 1]++; stopped = true; }
      if (k === looks && sig) finalSig++;
    }
  }
  let cum = 0;
  return { cumulative: firstSig.map((c) => (cum += c) / tests), finalOnly: finalSig / tests, chunk };
}

export function AbPower() {
  const [base, setBase] = useState(5); // %
  const [mde, setMde] = useState(10); // relative %
  const [alpha, setAlpha] = useState(0.05);
  const [power, setPower] = useState(0.8);
  const [peek, setPeek] = useState(false);
  const [seed, setSeed] = useState(1);

  const p1 = base / 100, p2 = p1 * (1 + mde / 100);
  const valid = p2 < 1;
  const { n, za, zb, pbar } = sampleSize(p1, valid ? p2 : 0.999, alpha, power);
  const nMax = Math.max(100, n * 2.5);
  const pts: [number, number][] = Array.from({ length: 121 }, (_, i) => { const x = (nMax * i) / 120; return [x, powerAt(x, p1, p2, alpha)]; });
  const sim = useMemo(() => (peek ? peekSim(p1, Math.min(n, 50000), alpha, seed) : null), [peek, p1, n, alpha, seed]);

  return (
    <div>
      <div className="w-controls">
        <Slider label="Baseline conversion" value={base} min={0.5} max={50} step={0.5} onChange={setBase} show={`${base}%`} />
        <Slider label="Minimum detectable effect (relative)" value={mde} min={1} max={50} onChange={setMde} show={`+${mde}% → ${(p2 * 100).toFixed(2)}%`} />
      </div>
      <div className="w-controls">
        <Choice label="α (two-sided)" value={alpha} onChange={setAlpha} options={[0.1, 0.05, 0.01].map((a) => ({ value: a, label: String(a) }))} />
        <Choice label="Power (1 − β)" value={power} onChange={setPower} options={[0.7, 0.8, 0.9, 0.95].map((a) => ({ value: a, label: `${a * 100}%` }))} />
      </div>
      <div className="w-controls">
        <Stat label="Required users per group" value={valid ? n.toLocaleString() : '–'} tone="accent" />
        <Stat label="Total (both groups)" value={valid ? (2 * n).toLocaleString() : '–'} />
        <Stat label="Absolute lift" value={`${((p2 - p1) * 100).toFixed(2)} pts`} />
      </div>
      <div className="w-formula small">
        n = [ z<sub>1−α/2</sub>·√(2·p̄(1−p̄)) + z<sub>1−β</sub>·√(p₁(1−p₁) + p₂(1−p₂)) ]² / (p₂ − p₁)²
        <br />= [ {za.toFixed(3)}·√(2·{pbar.toFixed(4)}·{(1 - pbar).toFixed(4)}) + {zb.toFixed(3)}·√({p1.toFixed(4)}·{(1 - p1).toFixed(4)} + {p2.toFixed(4)}·{(1 - p2).toFixed(4)}) ]² / ({(p2 - p1).toFixed(4)})² ≈ <strong>{valid ? n.toLocaleString() : 'n/a'}</strong>
      </div>
      <div className="w-chart-title">Power vs users per group (dashed: your target power and required n)</div>
      <Chart label={`Power curve; ${n} users per group reach ${power * 100}% power`} height={220} xd={[0, nMax]} yd={[0, 1]} xLabel="users per group" yLabel="power" yFmt={(v) => `${Math.round(v * 100)}%`}>
        {(f) => <g>
          <path d={path(pts, f)} fill="none" stroke={COLORS.accent} strokeWidth={2} />
          <line x1={f.x(0)} x2={f.x(n)} y1={f.y(power)} y2={f.y(power)} stroke={COLORS.muted} strokeDasharray="4 3" />
          <line x1={f.x(n)} x2={f.x(n)} y1={f.y(0)} y2={f.y(power)} stroke={COLORS.muted} strokeDasharray="4 3" />
          <circle cx={f.x(n)} cy={f.y(power)} r={4} fill={COLORS.accent} />
        </g>}
      </Chart>

      <div className="w-sub">
        <Toggle label="Show the peeking problem (simulate 500 A/A tests)" checked={peek} onChange={setPeek} />
        {sim && <>
          <p className="small">Both groups have the <em>same</em> true rate ({base}%), so every "significant" result is a false positive. Each test collects {sim.chunk.toLocaleString()} users per group at a time and checks the p-value after every chunk (10 looks).</p>
          <Chart label="False positive rate rises with the number of peeks" height={200} xd={[0.5, 10.5]} yd={[0, Math.max(0.3, ...sim.cumulative) * 1.1]} xLabel="number of looks so far" yLabel="false positives" yFmt={(v) => `${Math.round(v * 100)}%`}>
            {(f) => <g>
              {sim.cumulative.map((c, i) => <rect key={i} x={f.x(i + 1) - 12} width={24} y={f.y(c)} height={f.y(0) - f.y(c)} fill={COLORS.bad} opacity={0.75} />)}
              <line x1={f.x(0.5)} x2={f.x(10.5)} y1={f.y(alpha)} y2={f.y(alpha)} stroke={COLORS.accent} strokeDasharray="5 4" />
              <text x={f.x(0.55)} y={f.y(alpha) - 5} textAnchor="start" className="w-tick">α = {alpha}</text>
            </g>}
          </Chart>
          <div className="w-controls">
            <Stat label="Check once, at the planned end" value={`${fmt(sim.finalOnly * 100, 1)}%`} tone="good" />
            <Stat label="Stop at the first p < α (10 peeks)" value={`${fmt(sim.cumulative[9] * 100, 1)}%`} tone="bad" />
            <button className="btn ghost" onClick={() => setSeed((s) => s + 1)}>Re-run simulation</button>
          </div>
          <p className="small muted">Fixes: pick n in advance and look once, or use a sequential method designed for peeking (e.g. alpha spending, always-valid p-values).</p>
        </>}
      </div>
    </div>
  );
}
