import { useMemo, useState } from 'react';
import { Chart, COLORS, fmt } from './chart';
import { mean, mulberry32, randn, sd, tInv } from './stats';
import { Choice, Slider, Stat } from './ui';

const MU = 50, SIGMA = 12, PER_BATCH = 50;

/** Builds `batches × 50` t-intervals for the mean of N(50, 12²) from samples of size n. */
function simulate(seed: number, n: number, conf: number, batches: number) {
  const rng = mulberry32(seed * 7919 + n);
  const tcrit = tInv(1 - (1 - conf) / 2, n - 1);
  const out: { lo: number; hi: number; m: number; hit: boolean }[] = [];
  for (let k = 0; k < batches * PER_BATCH; k++) {
    const xs = Array.from({ length: n }, () => MU + SIGMA * randn(rng));
    const m = mean(xs), half = (tcrit * sd(xs)) / Math.sqrt(n);
    out.push({ lo: m - half, hi: m + half, m, hit: m - half <= MU && MU <= m + half });
  }
  return { out, tcrit };
}

export function CiCoverage() {
  const [n, setN] = useState(20);
  const [conf, setConf] = useState(0.95);
  const [seed, setSeed] = useState(1);
  const [batches, setBatches] = useState(1);
  const { out, tcrit } = useMemo(() => simulate(seed, n, conf, batches), [seed, n, conf, batches]);
  const shown = out.slice(-PER_BATCH);
  const hits = out.filter((c) => c.hit).length;
  const span = Math.max(...shown.map((c) => Math.max(MU - c.lo, c.hi - MU))) * 1.08;

  return (
    <div>
      <div className="w-controls">
        <Slider label="Sample size n" value={n} min={3} max={100} onChange={(v) => { setN(v); setBatches(1); }} />
        <Choice label="Confidence level" value={conf} onChange={(c) => { setConf(c); setBatches(1); }} options={[0.8, 0.9, 0.95, 0.99].map((c) => ({ value: c, label: `${c * 100}%` }))} />
      </div>
      <div className="w-controls">
        <button className="btn primary" onClick={() => setBatches((b) => Math.min(200, b + 1))}>Add 50 more intervals</button>
        <button className="btn" onClick={() => setBatches((b) => Math.min(200, b + 20))}>Add 1,000</button>
        <button className="btn ghost" onClick={() => { setSeed((s) => s + 1); setBatches(1); }}>Re-run</button>
      </div>
      <div className="w-chart-title">Latest {PER_BATCH} intervals; true mean μ = {MU} (dashed). Red = missed μ.</div>
      <Chart label={`${shown.length} confidence intervals; ${shown.filter((c) => !c.hit).length} miss the true mean`} height={340} xd={[MU - span, MU + span]} yd={[0, PER_BATCH + 1]} xLabel="minutes (sample mean ± margin of error)" hideY>
        {(f) => <g>
          <line x1={f.x(MU)} x2={f.x(MU)} y1={f.t} y2={f.y(0)} stroke={COLORS.muted} strokeDasharray="5 4" />
          {shown.map((c, i) => {
            const y = f.y(i + 1), col = c.hit ? COLORS.accent : COLORS.bad;
            return <g key={i}>
              <line x1={f.x(c.lo)} x2={f.x(c.hi)} y1={y} y2={y} stroke={col} strokeWidth={c.hit ? 1.6 : 2.4} />
              <circle cx={f.x(c.m)} cy={y} r={2} fill={col} />
            </g>;
          })}
        </g>}
      </Chart>
      <div className="w-controls">
        <Stat label="Intervals built" value={out.length.toLocaleString()} />
        <Stat label="Contain μ (running coverage)" value={`${((100 * hits) / out.length).toFixed(1)}%`} tone={Math.abs(hits / out.length - conf) < 0.03 ? 'good' : 'accent'} />
        <Stat label="Target" value={`${conf * 100}%`} />
        <Stat label={`t critical (df ${n - 1})`} value={fmt(tcrit, 3)} />
      </div>
      <p className="small muted">Each interval is x̄ ± t·s/√n from a fresh sample (population: N({MU}, {SIGMA}²)). "95% confidence" describes the <em>method</em>: about 95% of intervals built this way capture μ. Any single interval either does or does not.</p>
    </div>
  );
}
