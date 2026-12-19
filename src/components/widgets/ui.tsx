/** Small accessible form controls shared by the widgets. */
import { useId, type ReactNode } from 'react';

export function Slider({ label, value, min, max, step = 1, onChange, show }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; show?: string }) {
  const id = useId();
  return (
    <div className="w-field">
      <label htmlFor={id}>{label}: <strong>{show ?? value}</strong></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

export function NumField({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (v: number) => void; step?: number }) {
  const id = useId();
  return (
    <div className="w-field narrow">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="number" className="w-num" step={step} value={Number.isFinite(value) ? value : ''} onChange={(e) => e.target.value !== '' && onChange(Number(e.target.value))} />
    </div>
  );
}

export function Choice<T extends string | number>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="w-field">
      <span className="w-label">{label}</span>
      <div className="w-pills" role="group" aria-label={label}>
        {options.map((o) => (
          <button key={String(o.value)} type="button" className={`pill ${o.value === value ? 'on' : ''}`} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="w-toggle"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /> {label}</label>
  );
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: 'good' | 'bad' | 'accent' }) {
  return (
    <div className={`w-stat ${tone ?? ''}`}>
      <div className="w-stat-v">{value}</div>
      <div className="w-stat-l">{label}</div>
    </div>
  );
}

export function Legend({ items }: { items: { color: string; label: string }[] }) {
  return (
    <div className="w-legend small">
      {items.map((i) => <span key={i.label}><i style={{ background: i.color }} />{i.label}</span>)}
    </div>
  );
}
