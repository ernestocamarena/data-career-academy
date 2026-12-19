/** Minimal SVG charting for the widgets: a responsive frame, axes with nice ticks, bars and line paths. */
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Hist } from './stats';

export const COLORS = { accent: '#2f5bd3', accent2: '#0f8b8d', bad: '#c2412d', good: '#1f8a4c', muted: '#6b7079', grid: '#ececea', warn: '#d99a1e', light: '#b9c7ee' };

export interface Frame {
  w: number; h: number;
  l: number; r: number; t: number; b: number;
  xd: [number, number]; yd: [number, number];
  x: (v: number) => number;
  y: (v: number) => number;
}

export function niceTicks(lo: number, hi: number, count = 5): number[] {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}

/** Compact number formatting for tick labels and readouts. */
export function fmt(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return v > 0 ? '∞' : '−∞';
  const a = Math.abs(v);
  if (a >= 1e6) return `${+(v / 1e6).toFixed(1)}M`;
  if (a >= 1e4) return `${+(v / 1e3).toFixed(1)}k`;
  if (a >= 100) return Math.round(v).toLocaleString();
  return String(+v.toFixed(digits));
}

/** Tracks the rendered width of a container so charts draw at real pixel size (readable text on phones). */
function useWidth(initial = 640): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(initial);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(Math.max(220, Math.round(el.clientWidth)));
    const ro = new ResizeObserver(([e]) => setW(Math.max(220, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

interface ChartProps {
  label: string; // accessible description
  height?: number;
  xd: [number, number];
  yd: [number, number];
  xLabel?: string;
  yLabel?: string;
  xFmt?: (v: number) => string;
  yFmt?: (v: number) => string;
  hideY?: boolean;
  children: (f: Frame) => ReactNode;
}

export function Chart({ label, height = 240, xd, yd, xLabel, yLabel, xFmt = (v) => fmt(v), yFmt = (v) => fmt(v), hideY, children }: ChartProps) {
  const [ref, w] = useWidth();
  const m = { l: hideY ? 14 : 50, r: 14, t: 10, b: xLabel ? 40 : 26 };
  const sx = (w - m.l - m.r) / (xd[1] - xd[0] || 1);
  const sy = (height - m.t - m.b) / (yd[1] - yd[0] || 1);
  const f: Frame = { w, h: height, ...m, xd, yd, x: (v) => m.l + (v - xd[0]) * sx, y: (v) => height - m.b - (v - yd[0]) * sy };
  const xt = niceTicks(xd[0], xd[1], Math.max(3, Math.floor(w / 90)));
  const yt = niceTicks(yd[0], yd[1], 4);
  return (
    <div ref={ref} className="w-chart">
      <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} role="img" aria-label={label}>
        {!hideY && yt.map((v) => (
          <g key={`y${v}`}>
            <line x1={m.l} x2={w - m.r} y1={f.y(v)} y2={f.y(v)} stroke={COLORS.grid} />
            <text x={m.l - 6} y={f.y(v) + 4} textAnchor="end" className="w-tick">{yFmt(v)}</text>
          </g>
        ))}
        <line x1={m.l} x2={w - m.r} y1={height - m.b} y2={height - m.b} stroke="#bfc2c8" />
        {xt.map((v) => (
          <g key={`x${v}`}>
            <line x1={f.x(v)} x2={f.x(v)} y1={height - m.b} y2={height - m.b + 4} stroke="#bfc2c8" />
            <text x={f.x(v)} y={height - m.b + 16} textAnchor="middle" className="w-tick">{xFmt(v)}</text>
          </g>
        ))}
        {xLabel && <text x={m.l + (w - m.l - m.r) / 2} y={height - 4} textAnchor="middle" className="w-axis-label">{xLabel}</text>}
        {yLabel && !hideY && <text transform={`translate(12 ${m.t + (height - m.t - m.b) / 2}) rotate(-90)`} textAnchor="middle" className="w-axis-label">{yLabel}</text>}
        <svg x={m.l} y={0} width={Math.max(0, w - m.l - m.r)} height={height} overflow="hidden">
          <g transform={`translate(${-m.l} 0)`}>{children(f)}</g>
        </svg>
      </svg>
    </div>
  );
}

/** SVG path through points (data coordinates). */
export function path(pts: [number, number][], f: Frame): string {
  return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f.x(x).toFixed(1)},${f.y(y).toFixed(1)}`).join('');
}

/** Closed area under a curve down to y = 0. */
export function area(pts: [number, number][], f: Frame): string {
  if (!pts.length) return '';
  return `${path(pts, f)}L${f.x(pts[pts.length - 1][0]).toFixed(1)},${f.y(0).toFixed(1)}L${f.x(pts[0][0]).toFixed(1)},${f.y(0).toFixed(1)}Z`;
}

/** Sample a function on [lo, hi]. */
export function curve(fn: (x: number) => number, lo: number, hi: number, n = 160): [number, number][] {
  if (!(hi > lo)) return [];
  return Array.from({ length: n + 1 }, (_, i) => {
    const x = lo + ((hi - lo) * i) / n;
    return [x, fn(x)] as [number, number];
  });
}

export function Bars({ f, h, fill = COLORS.light, scale = 1 }: { f: Frame; h: Hist; fill?: string; scale?: number }) {
  return (
    <g>
      {h.counts.map((c, i) => {
        const x0 = f.x(h.lo + i * h.width), x1 = f.x(h.lo + (i + 1) * h.width);
        const y = f.y(c * scale);
        return c > 0 ? <rect key={i} x={x0 + 0.5} width={Math.max(0.5, x1 - x0 - 1)} y={y} height={Math.max(0, f.y(0) - y)} fill={fill} /> : null;
      })}
    </g>
  );
}
