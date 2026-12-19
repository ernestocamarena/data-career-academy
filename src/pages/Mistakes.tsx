import { useState } from 'react';
import { Link } from 'react-router-dom';
import { findQuestion } from '../content/curriculum';
import { QuestionCard } from '../components/QuestionCard';
import { useProgress } from '../lib/storage';

export function Mistakes() {
  const p = useProgress();
  const [showResolved, setShowResolved] = useState(false);
  const [retrying, setRetrying] = useState<string | null>(null);
  const entries = Object.entries(p.mistakes)
    .filter(([id, m]) => findQuestion(id) && (showResolved || !m.resolved || id === retrying))
    .sort((a, b) => b[1].lastWrong - a[1].lastWrong);

  return (
    <div className="page">
      <header className="page-head">
        <h1>Mistake journal</h1>
        <p className="muted">Every quiz or review question you've missed. Re-solve them until they're resolved: this is some of the most valuable studying you can do.</p>
      </header>
      <label className="small row gap"><input type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} /> Show resolved</label>
      {entries.length === 0 && <div className="card muted">{showResolved ? 'No mistakes recorded yet.' : 'No open mistakes. Nice.'}</div>}
      {entries.map(([id, m]) => {
        const f = findQuestion(id)!;
        return (
          <div key={id} className="card mistake">
            <div className="row between">
              <div>
                <Link to={`/lesson/${f.lessonId}`} className="small">{f.lesson.title}</Link>
                <span className="tag subtle ml">{f.question.concept}</span>
                {m.resolved && <span className="tag ok ml">Resolved</span>}
              </div>
              <span className="small muted">Missed {m.count}× · last {new Date(m.lastWrong).toLocaleDateString()}</span>
            </div>
            {retrying === id ? (
              <QuestionCard q={f.question} mode="review" lessonId={f.lessonId} trackId={f.trackId} />
            ) : (
              <>
                <p className="mistake-prompt">{f.question.prompt.replace(/[*`]/g, '').slice(0, 220)}{f.question.prompt.length > 220 ? '…' : ''}</p>
                {m.lastAnswer && <p className="small"><span className="muted">Your last answer:</span> <code className="wrong-answer">{m.lastAnswer.slice(0, 300)}</code></p>}
                <button className="btn" onClick={() => setRetrying(id)}>Re-solve</button>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
