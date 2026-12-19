import { useMemo, useState } from 'react';
import { Chart, fmt } from './chart';
import { corr, linFit, mulberry32, randn } from './stats';
import { Legend, Slider, Stat, Toggle } from './ui';

const GROUPS = [
  { label: 'Age 18–39', color: '#7aa2f7' },
  { label: 'Age 40–64', color: '#2f5bd3' },
  { label: 'Age 65+', color: '#1b2f73' },
];

/**
 * 300 simulated patients. Age group drives BOTH medication use and hospital visits (the confounder).
 * Within an age group, more medication slightly *reduces* visits (a protective effect).
 */
function simulate(strength: number, seed: number) {
  const rng = mulberry32(seed);
  return Array.from({ length: 300 }, (_, i) => {
    const g = i % 3;
    const meds = Math.max(0, 2 + 3 * strength * g + 0.9 * randn(rng));
    const visits = Math.max(0, 3 + 3.5 * strength * g - 0.45 * (meds - (2 + 3 * strength * g)) + 0.7 * randn(rng));
    return { g, meds, visits };
  });
}

export function CorrelationCausation() {
  const [strength, setStrength] = useState(0.8);
  const [byGroup, setByGroup] = useState(true);
  const [seed, setSeed] = useState(1);
  const pts = useMemo(() => simulate(strength, seed), [strength, seed]);

  const xs = pts.map((p) => p.meds), ys = pts.map((p) => p.visits);
  const overall = linFit(xs, ys);
  const groups = GROUPS.map((_, g) => {
    const sub = pts.filter((p) => p.g === g);
    const gx = sub.map((p) => p.meds), gy = sub.map((p) => p.visits);
    return { r: corr(gx, gy), fit: linFit(gx, gy), lo: Math.min(...gx), hi: Math.max(...gx) };
  });
  const xd: [number, number] = [0, Math.max(...xs) * 1.05];
  const yd: [number, number] = [0, Math.max(...ys) * 1.05];

  return (
    <div>
      <div className="w-controls">
        <Slider label="Confounder strength (how much age drives both)" value={strength} min={0} max={1} step={0.05} onChange={setStrength} show={strength.toFixed(2)} />
        <Toggle label="Color by age group & show within-group trends" checked={byGroup} onChange={setByGroup} />
        <button className="btn ghost" onClick={() => setSeed((s) => s + 1)}>Re-run</button>
      </div>
      <Chart label={`Medication use vs hospital visits; overall r = ${overall.r.toFixed(2)}`} height={280} xd={xd} yd={yd} xLabel="daily medications" yLabel="hospital visits / yr">
        {(f) => <g>
          {pts.map((p, i) => <circle key={i} cx={f.x(p.meds)} cy={f.y(p.visits)} r={3} fill={byGroup ? GROUPS[p.g].color : '#8a8f98'} opacity={0.6} />)}
          <line x1={f.x(xd[0])} x2={f.x(xd[1])} y1={f.y(overall.a + overall.b * xd[0])} y2={f.y(overall.a + overall.b * xd[1])} stroke="#1d1f23" strokeWidth={2} strokeDasharray="7 4" />
          {byGroup && groups.map((g, i) => <line key={i} x1={f.x(g.lo)} x2={f.x(g.hi)} y1={f.y(g.fit.a + g.fit.b * g.lo)} y2={f.y(g.fit.a + g.fit.b * g.hi)} stroke={GROUPS[i].color} strokeWidth={3} />)}
        </g>}
      </Chart>
      <Legend items={[{ color: '#1d1f23', label: 'Overall trend (all patients)' }, ...(byGroup ? GROUPS.map((g) => ({ color: g.color, label: `${g.label} trend` })) : [])]} />
      <div className="w-controls">
        <Stat label="Overall correlation" value={overall.r.toFixed(2)} tone={overall.r > 0 ? 'bad' : 'good'} />
        {groups.map((g, i) => <Stat key={i} label={`Within ${GROUPS[i].label}`} value={g.r.toFixed(2)} tone={g.r > 0 ? 'bad' : 'good'} />)}
      </div>
      <p className="small muted">
        {overall.r > 0 && groups.every((g) => g.r < 0)
          ? `Simpson's paradox: overall, more medication goes with more hospital visits (r = ${fmt(overall.r)}), yet inside every age group the relationship is negative. Older patients take more medication and are hospitalized more; age is the confounder. Compare like with like (stratify or control for age) before talking about causes.`
          : 'With a weak confounder, the overall and within-group correlations agree. Slide the strength up to see the overall trend flip sign while every age group keeps its negative trend.'}
      </p>
    </div>
  );
}
