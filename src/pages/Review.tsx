import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { findQuestion } from '../content/curriculum';
import { QuestionCard } from '../components/QuestionCard';
import { dueCards } from '../lib/analytics';
import { Markdown } from '../lib/markdown';
import { getProgress, useProgress } from '../lib/storage';

const SESSION_SIZE = 20;

/** Interleave: round-robin across tracks so consecutive questions come from different topics. */
function interleave(qids: string[]): string[] {
  const byTrack = new Map<string, string[]>();
  for (const id of qids.sort(() => Math.random() - 0.5)) {
    const t = findQuestion(id)!.trackId;
    byTrack.set(t, [...(byTrack.get(t) ?? []), id]);
  }
  const out: string[] = [];
  const lists = [...byTrack.values()];
  while (lists.some((l) => l.length)) for (const l of lists) if (l.length) out.push(l.shift()!);
  return out;
}

export function Review() {
  const p = useProgress();
  const due = dueCards(p);
  const [session, setSession] = useState<string[] | null>(null);
  const [i, setI] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState({ right: 0, total: 0 });

  const upcoming = useMemo(() => {
    const now = Date.now();
    const days = [1, 2, 3, 7].map((d) => ({ d, n: Object.values(p.cards).filter((c) => c.due > now && c.due <= now + d * 86400000).length }));
    return days;
  }, [p.cards]);

  const start = (ids: string[]) => {
    setSession(interleave([...ids]).slice(0, SESSION_SIZE));
    setI(0);
    setAnswered(false);
    setScore({ right: 0, total: 0 });
  };

  if (session && i < session.length) {
    const found = findQuestion(session[i])!;
    return (
      <div className="page">
        <header className="page-head">
          <h1>Review</h1>
          <div className="quiz-progress">
            <span className="small muted">{i + 1} of {session.length} · from <em>{found.lesson.title}</em></span>
            <div className="bar"><div className="bar-fill accent" style={{ width: `${(i / session.length) * 100}%` }} /></div>
          </div>
        </header>
        <QuestionCard
          key={session[i] + i}
          q={found.question}
          mode="review"
          lessonId={found.lessonId}
          trackId={found.trackId}
          onDone={(c) => {
            setAnswered(true);
            setScore((s) => ({ right: s.right + (c ? 1 : 0), total: s.total + 1 }));
          }}
        />
        <div className="row between">
          <button className="btn ghost" onClick={() => setSession(null)}>End session</button>
          {answered && <button className="btn primary" onClick={() => { setI(i + 1); setAnswered(false); window.scrollTo(0, 0); }}>Next →</button>}
        </div>
      </div>
    );
  }

  if (session && i >= session.length) {
    return (
      <div className="page">
        <div className="card result-card pass">
          <div className="big-score">{score.total ? Math.round((score.right / score.total) * 100) : 0}%</div>
          <h2>Review session complete</h2>
          <p>{score.right} of {score.total} recalled. Missed items come back tomorrow; recalled items are spaced further out.</p>
          <div className="row gap">
            {dueCards(getProgress()).length > 0 && <button className="btn" onClick={() => start(dueCards(getProgress()))}>Keep going ({dueCards(getProgress()).length} more due)</button>}
            <Link to="/" className="btn primary">Back to dashboard</Link>
          </div>
        </div>
      </div>
    );
  }

  const allCards = Object.keys(p.cards).filter((id) => findQuestion(id));
  return (
    <div className="page">
      <header className="page-head">
        <h1>Review</h1>
        <p className="muted">Spaced repetition: questions you've answered come back just before you'd forget them, mixed across topics.</p>
      </header>
      <div className="grid two">
        <section className="card hero">
          <div className="eyebrow">Due now</div>
          <div className="big-number">{due.length}</div>
          {due.length > 0 ? (
            <button className="btn primary" onClick={() => start(due)}>Start review ({Math.min(due.length, SESSION_SIZE)} question{Math.min(due.length, SESSION_SIZE) === 1 ? "" : "s"})</button>
          ) : (
            <p className="muted">Nothing due. {allCards.length === 0 ? 'Take a lesson quiz to fill your queue.' : 'Come back tomorrow, or do an extra mixed practice round.'}</p>
          )}
          {due.length === 0 && allCards.length > 0 && <button className="btn mt" onClick={() => start(allCards)}>Extra mixed practice</button>}
        </section>
        <section className="card">
          <div className="eyebrow">Coming up</div>
          <table className="mini">
            <tbody>
              {upcoming.map((u) => <tr key={u.d}><td>Within {u.d} day{u.d > 1 ? 's' : ''}</td><td><strong>{u.n}</strong></td></tr>)}
              <tr><td>Total cards in your deck</td><td><strong>{allCards.length}</strong></td></tr>
            </tbody>
          </table>
          <div className="small muted mt">
            <Markdown text="**How scheduling works:** wrong → back tomorrow. Right but guessing → soon. Right and sure → 1 day, 3 days, then increasingly longer gaps." />
          </div>
        </section>
      </div>
    </div>
  );
}
