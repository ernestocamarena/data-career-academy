import { useMemo, useState } from 'react';
import { getTables } from '../../lib/sqlEngine';
import { Chart, COLORS, fmt } from './chart';
import { linFit, mean, mulberry32, randn, sd } from './stats';
import { Choice, Legend, Slider, Stat, Toggle } from './ui';

type Source = 'synthetic' | 'patients';
interface Data { xs: number[]; ys: number[]; xLabel: string; yLabel: string }

function synthetic(slope: number, noise: number, seed: number): Data {
  const rng = mulberry32(seed);
  const xs = Array.from({ length: 40 }, () => Math.round((1 + rng() * 11) * 10) / 10);
  return { xs, ys: xs.map((x) => 40 + slope * x + noise * randn(rng)), xLabel: 'app sessions per week', yLabel: 'monthly spend ($)' };
}

/** Real practice data: each patient's age (end of 2025) vs. their average encounter charge. */
function patients(): Data {
  const t = getTables();
  const P = t.find((x) => x.name === 'patients')!, E = t.find((x) => x.name === 'encounters')!;
  const sums = new Map<number, [number, number]>();
  for (const r of E.rows) {
    const s = sums.get(r[1] as number) ?? [0, 0];
    s[0] += Number(r[7]); s[1]++;
    sums.set(r[1] as number, s);
  }
  const xs: number[] = [], ys: number[] = [];
  for (const r of P.rows) {
    const s = sums.get(r[0] as number);
    if (!s) continue;
    xs.push(2025 - Number(String(r[4]).slice(0, 4)));
    ys.push(s[0] / s[1]);
  }
  return { xs, ys, xLabel: 'patient age (years)', yLabel: 'avg charge per visit ($)' };
}

export function RegressionPlayground() {
  const [src, setSrc] = useState<Source>('synthetic');
  const [slope, setSlope] = useState(3);
  const [noise, setNoise] = useState(6);
  const [seed, setSeed] = useState(1);
  const [outlier, setOutlier] = useState(false);
  const [mb, setMb] = useState(0); // manual slope
  const [mc, setMc] = useState<number | null>(null); // manual line height at x̄ (null = ȳ)

  const base = useMemo(() => (src === 'patients' ? patients() : synthetic(slope, noise, seed)), [src, slope, noise, seed]);
  const data = useMemo(() => {
    if (!outlier) return base;
    const f0 = linFit(base.xs, base.ys);
    const xo = Math.max(...base.xs) * 1.35;
    const yo = f0.a + f0.b * xo - (f0.b >= 0 ? 1 : -1) * 4 * sd(base.ys);
    return { ...base, xs: [...base.xs, xo], ys: [...base.ys, yo] };
  }, [base, outlier]);

  const { xs, ys } = data;
  const fit = linFit(xs, ys);
  const mx = mean(xs), my = mean(ys), sx = sd(xs), sy = sd(ys);
  const height = mc ?? my;
  const manualA = height - mb * mx;
  const sse = (a: number, b: number) => xs.reduce((s, x, i) => s + (ys[i] - (a + b * x)) ** 2, 0);
  const sseFit = sse(fit.a, fit.b), sseMan = sse(manualA, mb);
  const resid = xs.map((x, i) => ys[i] - (fit.a + fit.b * x));
  const slopeMax = +(2.5 * (sy / sx)).toPrecision(2);

  const xPad = (Math.max(...xs) - Math.min(...xs)) * 0.05 || 1;
  const xd: [number, number] = [Math.min(...xs) - xPad, Math.max(...xs) + xPad];
  const yPad = (Math.max(...ys) - Math.min(...ys)) * 0.06 || 1;
  const yd: [number, number] = [Math.min(...ys) - yPad, Math.max(...ys) + yPad];
  const rMax = Math.max(...resid.map(Math.abs)) * 1.1 || 1;
  const isOut = (i: number) => outlier && i === xs.length - 1;
  const switchSrc = (s: Source) => { setSrc(s); setMb(0); setMc(null); };

  return (
    <div>
      <div className="w-controls">
        <Choice label="Data" value={src} onChange={switchSrc} options={[{ value: 'synthetic', label: 'Synthetic (adjustable)' }, { value: 'patients', label: 'Real: patient age vs avg charge' }]} />
        <Toggle label="Add a high-leverage outlier" checked={outlier} onChange={setOutlier} />
      </div>
      {src === 'synthetic' && (
        <div className="w-controls">
          <Slider label="True slope" value={slope} min={-5} max={5} step={0.5} onChange={setSlope} />
          <Slider label="Noise (SD)" value={noise} min={0} max={20} step={1} onChange={setNoise} />
          <button className="btn ghost" onClick={() => setSeed((s) => s + 1)}>Re-run</button>
        </div>
      )}
      <div className="w-controls">
        <Slider label="Your line: slope" value={mb} min={-slopeMax} max={slopeMax} step={slopeMax / 100} onChange={setMb} show={fmt(mb, 3)} />
        <Slider label="Your line: height at x̄" value={height} min={+(my - 2 * sy).toPrecision(3)} max={+(my + 2 * sy).toPrecision(3)} step={sy / 50} onChange={setMc} show={fmt(height)} />
        <button className="btn ghost" onClick={() => { setMb(fit.b); setMc(my); }}>Snap to best fit</button>
      </div>
      <Chart label={`Scatter plot, r = ${fit.r.toFixed(2)}`} height={260} xd={xd} yd={yd} xLabel={data.xLabel} yLabel={data.yLabel}>
        {(f) => <g>
          {xs.map((x, i) => <circle key={i} cx={f.x(x)} cy={f.y(ys[i])} r={isOut(i) ? 6 : 3.2} fill={isOut(i) ? COLORS.bad : COLORS.accent} opacity={isOut(i) ? 1 : 0.55} />)}
          <line x1={f.x(xd[0])} x2={f.x(xd[1])} y1={f.y(fit.a + fit.b * xd[0])} y2={f.y(fit.a + fit.b * xd[1])} stroke={COLORS.accent2} strokeWidth={2.2} />
          <line x1={f.x(xd[0])} x2={f.x(xd[1])} y1={f.y(manualA + mb * xd[0])} y2={f.y(manualA + mb * xd[1])} stroke={COLORS.warn} strokeWidth={2} strokeDasharray="6 4" />
        </g>}
      </Chart>
      <Legend items={[{ color: COLORS.accent2, label: `Least squares: ŷ = ${fmt(fit.a, 3)} + ${fmt(fit.b, 3)}·x` }, { color: COLORS.warn, label: `Your line: ŷ = ${fmt(manualA, 3)} + ${fmt(mb, 3)}·x` }]} />
      <div className="w-controls">
        <Stat label="Your SSE" value={fmt(sseMan)} tone={sseMan <= sseFit * 1.01 ? 'good' : 'bad'} />
        <Stat label="Least-squares SSE (the minimum)" value={fmt(sseFit)} />
        <Stat label="Correlation r" value={fit.r.toFixed(3)} tone="accent" />
        <Stat label="R² (variance explained)" value={(fit.r ** 2).toFixed(3)} />
      </div>
      <div className="w-chart-title">Residuals of the least-squares line (actual − predicted)</div>
      <Chart label="Residual plot" height={150} xd={xd} yd={[-rMax, rMax]} xLabel={data.xLabel} yLabel="residual">
        {(f) => <g>
          <line x1={f.x(xd[0])} x2={f.x(xd[1])} y1={f.y(0)} y2={f.y(0)} stroke={COLORS.muted} />
          {resid.map((r, i) => <circle key={i} cx={f.x(xs[i])} cy={f.y(r)} r={isOut(i) ? 5 : 2.8} fill={isOut(i) ? COLORS.bad : COLORS.accent2} opacity={0.65} />)}
        </g>}
      </Chart>
      <p className="small muted">SSE = sum of squared errors. Least squares picks the line with the smallest SSE, and it always passes through (x̄, ȳ). A good residual plot is a shapeless band around 0; curves or funnels mean the straight line is missing something. One far-out point can swing the whole line.</p>
    </div>
  );
}
