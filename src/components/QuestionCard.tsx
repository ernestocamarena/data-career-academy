import { useState } from 'react';
import type { Confidence, Question } from '../types';
import { Markdown } from '../lib/markdown';
import { gradeSql, runQuery, type QueryResult } from '../lib/sqlEngine';
import { recordAnswer, markPracticeDone } from '../lib/storage';
import { ResultTable, SqlEditor } from './SqlEditor';
import { gradePython, runPython, type PyDisplay, type PyRun } from '../lib/python/client';
import { PyEditor, PyOutput, PyStatusLine, PyValue } from './Python';

export type Mode = 'practice' | 'quiz' | 'review';

interface Props {
  q: Question;
  mode: Mode;
  lessonId: string;
  trackId: string;
  number?: number;
  onDone?: (correct: boolean) => void;
}

const CONF_LABELS: Record<Confidence, string> = { 1: 'Guessing', 2: 'Unsure', 3: 'Sure' };

function normText(s: string) {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function QuestionCard({ q, mode, lessonId, trackId, number, onDone }: Props) {
  const [choice, setChoice] = useState<number | null>(null);
  const [multi, setMulti] = useState<number[]>([]);
  const [text, setText] = useState(q.type === 'sql' || q.type === 'python' ? (q.starter ?? '') : '');
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [result, setResult] = useState<{ correct: boolean; message?: string } | null>(null);
  const [runOut, setRunOut] = useState<QueryResult | null>(null);
  const [expected, setExpected] = useState<QueryResult | null>(null);
  const [runErr, setRunErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [tries, setTries] = useState(0);
  const [computedAnswer, setComputedAnswer] = useState<number | null>(null);
  const [pyOut, setPyOut] = useState<PyRun | null>(null);
  const [pyExpected, setPyExpected] = useState<PyDisplay>(null);

  const graded = mode !== 'practice';
  const locked = graded && result !== null;
  const practiceSolved = mode === 'practice' && result?.correct;

  const hasAnswer =
    q.type === 'mcq' ? choice !== null : q.type === 'multi' ? multi.length > 0 : text.trim().length > 0;

  async function run() {
    if (q.type === 'python') {
      setBusy(true);
      try {
        setPyOut(await runPython(text));
      } catch (e) {
        setPyOut({ stdout: '', display: null, error: (e as Error).message, figures: [] });
      }
      setBusy(false);
      return;
    }
    if (q.type !== 'sql') return;
    setBusy(true);
    setRunErr(null);
    try {
      setRunOut(await runQuery(text));
    } catch (e) {
      setRunOut(null);
      setRunErr((e as Error).message);
    }
    setBusy(false);
  }

  async function submit() {
    if (!hasAnswer || locked) return;
    if (graded && confidence === null) return;
    setBusy(true);
    let correct = false;
    let message: string | undefined;
    let userAnswer = '';
    switch (q.type) {
      case 'mcq':
        correct = choice === q.answer;
        userAnswer = q.choices[choice!];
        break;
      case 'multi': {
        const a = [...multi].sort().join(',');
        correct = a === [...q.answers].sort().join(',');
        userAnswer = multi.map((i) => q.choices[i]).join('; ');
        break;
      }
      case 'numeric': {
        const n = Number(text.replace(/[,%$\s]/g, ''));
        correct = !Number.isNaN(n) && Math.abs(n - q.answer) <= (q.tolerance ?? 1e-9);
        userAnswer = text;
        break;
      }
      case 'computed': {
        const n = Number(text.replace(/[,%$\s]/g, ''));
        let expectedValue: number | null = null;
        try {
          const r = await runQuery(q.query);
          expectedValue = Number(r.values[0]?.[0]);
        } catch {
          expectedValue = null;
        }
        setComputedAnswer(expectedValue);
        correct = expectedValue !== null && !Number.isNaN(n) && Math.abs(n - expectedValue) <= (q.tolerance ?? 0.01);
        if (!correct && !Number.isNaN(n) && expectedValue !== null && Math.abs(Math.abs(n) - Math.abs(expectedValue)) <= (q.tolerance ?? 0.01)) {
          message = 'Right size, wrong sign. Check whether amounts should be negative.';
        }
        userAnswer = text;
        break;
      }
      case 'text':
        correct = q.accept.some((a) => normText(a) === normText(text));
        userAnswer = text;
        break;
      case 'python': {
        try {
          const g = await gradePython(text, q);
          correct = g.correct;
          message = g.message ?? undefined;
          setPyOut(g.run);
          if (!correct && g.expected && (graded || tries >= 1)) setPyExpected(g.expected);
        } catch (e) {
          correct = false;
          message = (e as Error).message;
          setPyOut(null);
        }
        userAnswer = text;
        break;
      }
      case 'sql': {
        const g = await gradeSql(text, q.solution, q.orderMatters);
        correct = g.correct;
        message = g.message;
        if (g.actual) setRunOut(g.actual);
        setRunErr(g.actual ? null : g.message);
        if (!correct && g.expected && (graded || tries >= 1)) setExpected(g.expected);
        userAnswer = text;
        break;
      }
    }
    setBusy(false);
    setTries((t) => t + 1);
    setResult({ correct, message });
    // In practice mode only the first attempt is logged, so retries don't skew stats.
    if (graded || tries === 0) {
      recordAnswer({ qid: q.id, lessonId, trackId, concept: q.concept, correct, confidence: confidence ?? undefined, mode }, userAnswer);
    }
    if (mode === 'practice' && correct) markPracticeDone(lessonId, q.id);
    if (graded || correct) onDone?.(correct);
  }

  function retry() {
    setResult(null);
    setExpected(null);
    setPyExpected(null);
  }

  const status = result ? (result.correct ? 'correct' : 'wrong') : '';

  return (
    <div className={`card question ${status}`} data-qid={q.id}>
      <div className="q-head">
        {number !== undefined && <span className="q-num">{number}</span>}
        <span className="tag">{q.type === 'sql' ? 'SQL' : q.type === 'python' ? 'Python' : q.type === 'multi' ? 'Select all that apply' : q.type === 'numeric' ? 'Number' : q.type === 'computed' ? 'Hands-on: enter your result' : q.type === 'text' ? 'Short answer' : 'Multiple choice'}</span>
        <span className="tag subtle">{q.concept}</span>
        {practiceSolved && <span className="tag ok">Solved</span>}
      </div>
      <Markdown text={q.prompt} />

      {q.type === 'mcq' && (
        <div className="choices">
          {displayOrder(q.id, q.choices.length).map((i) => {
            const c = q.choices[i];
            const cls = locked ? (i === q.answer ? 'right' : i === choice ? 'picked-wrong' : '') : choice === i ? 'picked' : '';
            return (
              <button key={i} className={`choice ${cls}`} disabled={locked || !!practiceSolved} onClick={() => setChoice(i)}>
                <span className="radio" /> <Markdown text={c} inline />
              </button>
            );
          })}
        </div>
      )}

      {q.type === 'multi' && (
        <div className="choices">
          {displayOrder(q.id, q.choices.length).map((i) => {
            const c = q.choices[i];
            const on = multi.includes(i);
            const cls = locked ? (q.answers.includes(i) ? 'right' : on ? 'picked-wrong' : '') : on ? 'picked' : '';
            return (
              <button key={i} className={`choice multi ${cls}`} disabled={locked || !!practiceSolved} onClick={() => setMulti(on ? multi.filter((x) => x !== i) : [...multi, i])}>
                <span className="check" /> <Markdown text={c} inline />
              </button>
            );
          })}
        </div>
      )}

      {(q.type === 'numeric' || q.type === 'text' || q.type === 'computed') && (
        <input className="text-answer" value={text} disabled={locked || !!practiceSolved} placeholder={q.type === 'text' ? 'Your answer' : 'Enter a number'} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
      )}

      {q.type === 'sql' && (
        <>
          <SqlEditor value={text} onChange={setText} onRun={run} disabled={locked} />
          <div className="row gap">
            <button className="btn ghost" onClick={run} disabled={busy || !text.trim()}>▶ Run</button>
            <span className="muted small">Run to explore freely; submit when your result is ready.</span>
          </div>
          {runErr && <div className="sql-error">{runErr}</div>}
          {runOut && <ResultTable result={runOut} max={50} />}
        </>
      )}

      {q.type === 'python' && (
        <>
          <PyEditor value={text} onChange={setText} onRun={run} disabled={locked} />
          <div className="row gap">
            <button className="btn ghost" onClick={run} disabled={busy || !text.trim()}>▶ Run</button>
            <PyStatusLine busy={busy} />
            {!busy && <span className="muted small">Run to explore; submit when ready.{q.resultVar !== '' ? <> Your answer goes in <code>{q.resultVar ?? 'result'}</code>.</> : null}</span>}
          </div>
          {pyOut && <PyOutput out={pyOut} />}
        </>
      )}

      {graded && !locked && (
        <div className="confidence">
          <span className="small muted">How sure are you?</span>
          {([1, 2, 3] as Confidence[]).map((c) => (
            <button key={c} className={`pill ${confidence === c ? 'on' : ''}`} onClick={() => setConfidence(c)}>{CONF_LABELS[c]}</button>
          ))}
        </div>
      )}

      <div className="row gap q-actions">
        {!locked && !practiceSolved && (
          <button className="btn primary" disabled={!hasAnswer || busy || (graded && confidence === null)} onClick={submit}>
            {busy ? 'Checking…' : 'Submit'}
          </button>
        )}
        {mode === 'practice' && result && !result.correct && <button className="btn ghost" onClick={retry}>Try again</button>}
        {mode === 'practice' && q.hint && !practiceSolved && <button className="btn ghost" onClick={() => setShowHint((s) => !s)}>{showHint ? 'Hide hint' : 'Hint'}</button>}
        {mode === 'practice' && (tries >= 2 || practiceSolved) && <button className="btn ghost" onClick={() => setShowSolution((s) => !s)}>{showSolution ? 'Hide solution' : 'Show solution'}</button>}
        {graded && !locked && confidence === null && hasAnswer && <span className="small muted">Rate your confidence to submit.</span>}
      </div>

      {showHint && q.hint && <div className="callout hint"><Markdown text={q.hint} /></div>}

      {result && (
        <div className={`feedback ${result.correct ? 'ok' : 'bad'}`}>
          <strong>{result.correct ? '✓ Correct' : '✗ Not quite'}</strong>
          {result.message && !result.correct && <span> · {result.message}</span>}
          {(graded || result.correct || showSolution) && <Markdown text={q.explanation} />}
          {!result.correct && mode === 'practice' && tries < 2 && <p className="small muted">Have another go. The solution unlocks after 2 attempts.</p>}
        </div>
      )}

      {expected && !result?.correct && (
        <details className="expected">
          <summary>Expected result</summary>
          <ResultTable result={expected} max={20} />
        </details>
      )}

      {(showSolution || (graded && locked)) && q.type === 'computed' && computedAnswer !== null && (
        <div className="callout"><div className="small muted">Correct value</div><strong>{Number.isInteger(computedAnswer) ? computedAnswer.toLocaleString() : (Math.round(computedAnswer * 10000) / 10000).toLocaleString()}</strong></div>
      )}

      {pyExpected && !result?.correct && (
        <details className="expected">
          <summary>Expected <code>{q.type === 'python' ? (q.resultVar ?? 'result') : ''}</code></summary>
          <PyValue value={pyExpected} />
        </details>
      )}

      {(showSolution || (graded && locked)) && q.type === 'python' && (
        <div className="callout"><div className="small muted">Model solution</div><pre><code>{q.solution}</code></pre></div>
      )}

      {(showSolution || (graded && locked)) && q.type === 'sql' && (
        <div className="callout"><div className="small muted">Model solution</div><pre><code>{q.solution}</code></pre></div>
      )}
    </div>
  );
}

/** Stable per-question shuffle of choice positions, so the correct answer isn't predictable by position. Grading uses original indices. */
function displayOrder(id: string, n: number): number[] {
  let h = 2166136261;
  for (let k = 0; k < id.length; k++) h = Math.imul(h ^ id.charCodeAt(k), 16777619);
  const order = Array.from({ length: n }, (_, k) => k);
  for (let k = n - 1; k > 0; k--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (k + 1);
    [order[k], order[j]] = [order[j], order[k]];
  }
  return order;
}
