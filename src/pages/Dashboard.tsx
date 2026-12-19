import { Link } from 'react-router-dom';
import { tracks } from '../content/curriculum';
import { builtMastery, calibration, coachingTips, dueCards, nextLesson, readiness, retention, trackMastery, weakConcepts, weekSeconds, weeklySummary, totalSeconds } from '../lib/analytics';
import { Markdown } from '../lib/markdown';
import { useProgress } from '../lib/storage';

function pct(x: number) {
  return `${Math.round(x * 100)}%`;
}

function Bar({ value, tone = 'accent' }: { value: number; tone?: string }) {
  return (
    <div className="bar">
      <div className={`bar-fill ${tone}`} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function Dashboard() {
  const p = useProgress();
  const next = nextLesson(p);
  const ready = readiness(p);
  const due = dueCards(p).length;
  const wk = weekSeconds(p);
  const goal = p.settings.weeklyGoalHours;
  const ret = retention(p);
  const cal = calibration(p);
  const weak = weakConcepts(p);
  const tips = coachingTips(p);
  const summary = weeklySummary(p);
  const maxDay = Math.max(3600, ...wk.days.map((d) => d.seconds));
  const isNew = Object.keys(p.lessons).length === 0;

  return (
    <div className="page">
      <header className="page-head">
        <h1>{isNew ? 'Welcome' : 'Dashboard'}</h1>
        <p className="muted">
          {isNew ? 'Your path from beginner to Data Analyst, then Data Scientist. Start below.' : `${(totalSeconds(p) / 3600).toFixed(1)} hours studied in total.`}
        </p>
      </header>

      <div className="grid two">
        <section className="card hero">
          <div className="eyebrow">Up next</div>
          {next ? (
            <>
              <h2>{next.lesson.title}</h2>
              <p className="muted">{next.track.title} · about {next.lesson.minutes} min</p>
              <div className="row gap">
                {due > 0 && <Link className="btn" to="/review">Do {due} review{due > 1 ? 's' : ''} first</Link>}
                <Link className="btn primary" to={`/lesson/${next.lesson.id}`}>{p.lessons[next.lesson.id] ? 'Continue lesson' : 'Start lesson'}</Link>
              </div>
            </>
          ) : (
            <p>You've mastered every lesson built so far. New tracks are on the way; keep your reviews going.</p>
          )}
        </section>

        <section className="card">
          <div className="eyebrow">Coach's notes</div>
          <ul className="tips">
            {tips.map((t, i) => <li key={i}><Markdown text={t} inline /></li>)}
          </ul>
        </section>
      </div>

      <div className="grid three">
        <section className="card">
          <div className="eyebrow">Job readiness</div>
          <div className="metric-row"><span>Data Analyst</span><strong>{pct(ready.analyst)}</strong></div>
          <Bar value={ready.analyst} />
          <div className="metric-row mt"><span>Data Scientist</span><strong>{pct(ready.scientist)}</strong></div>
          <Bar value={ready.scientist} tone="accent2" />
          <p className="small muted mt">Weighted by how much each skill matters in hiring for that role, counting the whole curriculum.</p>
        </section>

        <section className="card">
          <div className="eyebrow">This week</div>
          <div className="metric-row"><span>{(wk.total / 3600).toFixed(1)} h of {goal} h goal</span><strong>{pct(wk.total / (goal * 3600))}</strong></div>
          <Bar value={wk.total / (goal * 3600)} tone="accent2" />
          <div className="week-chart">
            {wk.days.map((d, i) => (
              <div key={d.date} className="day" title={`${d.date}: ${(d.seconds / 3600).toFixed(1)} h`}>
                <div className="day-bar"><div style={{ height: `${(d.seconds / maxDay) * 100}%` }} /></div>
                <span>{DAYS[i]}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="eyebrow">Memory & calibration</div>
          <div className="metric-row"><span>Retention (30 days)</span><strong>{ret ? pct(ret.rate) : '—'}</strong></div>
          <p className="small muted">{ret ? `Based on ${ret.n} review answers.` : 'Appears after 5+ review answers.'}</p>
          <table className="mini">
            <thead><tr><th>When you say…</th><th>Right</th><th>n</th></tr></thead>
            <tbody>
              {cal.map((c) => (
                <tr key={c.confidence}>
                  <td>{['Guessing', 'Unsure', 'Sure'][c.confidence - 1]}</td>
                  <td>{c.accuracy === null ? '—' : pct(c.accuracy)}</td>
                  <td className="muted">{c.n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="card">
        <div className="eyebrow">Skill map</div>
        <div className="skill-map">
          {tracks.map((t) => {
            const m = trackMastery(p, t);
            const b = builtMastery(p, t);
            return (
              <Link key={t.id} to={`/track/${t.id}`} className="skill">
                <div className="skill-top">
                  <span>{t.title}</span>
                  <span className="muted small">{b.built ? `${b.mastered}/${b.total} lessons` : 'Coming soon'}</span>
                </div>
                <Bar value={m} tone={m >= 0.8 ? 'good' : m >= 0.3 ? 'accent' : 'accent'} />
              </Link>
            );
          })}
        </div>
      </section>

      <div className="grid two">
        <section className="card">
          <div className="eyebrow">Last 7 days</div>
          <ul className="plain">
            <li><strong>{summary.hours.toFixed(1)} h</strong> studied this week</li>
            <li><strong>{summary.answered}</strong> quiz and review answers{summary.accuracy !== null && <>, <strong>{pct(summary.accuracy)}</strong> correct</>}</li>
            <li><strong>{summary.mastered.length}</strong> lesson{summary.mastered.length === 1 ? '' : 's'} mastered{summary.mastered.length > 0 && `: ${summary.mastered.join(', ')}`}</li>
          </ul>
        </section>
        <section className="card">
          <div className="eyebrow">Weak spots</div>
          {weak.length === 0 ? (
            <p className="muted small">No weak concepts detected yet. They appear once a concept drops below 80% accuracy.</p>
          ) : (
            <table className="mini">
              <thead><tr><th>Concept</th><th>Track</th><th>Accuracy</th><th>Confident misses</th></tr></thead>
              <tbody>
                {weak.map((w) => (
                  <tr key={w.trackId + w.concept}>
                    <td>{w.concept}</td>
                    <td className="muted">{w.trackId}</td>
                    <td>{pct(w.accuracy)}</td>
                    <td>{w.confidentWrong || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
