import { useState } from 'react';
import type { QueryResult } from '../lib/sqlEngine';

export function ResultTable({ result, max = 100 }: { result: QueryResult; max?: number }) {
  if (result.columns.length === 0) return <p className="muted small">Statement ran. No rows returned.</p>;
  const rows = result.values.slice(0, max);
  return (
    <div className="result-wrap">
      <table className="result">
        <thead>
          <tr>{result.columns.map((c, i) => <th key={i}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j} className={v === null ? 'null' : typeof v === 'number' ? 'num' : ''}>
                  {v === null ? 'NULL' : typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 10000) / 10000 : String(v)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">
        {result.values.length} row{result.values.length === 1 ? '' : 's'}
        {result.values.length > max ? ` (showing first ${max})` : ''}
      </p>
    </div>
  );
}

interface Props {
  value: string;
  onChange: (v: string) => void;
  onRun?: () => void;
  disabled?: boolean;
  rows?: number;
  placeholder?: string;
}

export function SqlEditor({ value, onChange, onRun, disabled, rows = 6, placeholder = 'Write your SQL here…   (Ctrl+Enter to run)' }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <div className={`sql-editor ${focused ? 'focused' : ''}`}>
      <textarea
        spellCheck={false}
        value={value}
        disabled={disabled}
        rows={Math.max(rows, value.split('\n').length + 1)}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            onRun?.();
          } else if (e.key === 'Tab') {
            e.preventDefault();
            const t = e.currentTarget;
            const { selectionStart: s, selectionEnd: en } = t;
            const next = value.slice(0, s) + '  ' + value.slice(en);
            onChange(next);
            requestAnimationFrame(() => t.setSelectionRange(s + 2, s + 2));
          }
        }}
      />
    </div>
  );
}
