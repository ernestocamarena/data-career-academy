import { Link, useParams } from 'react-router-dom';
import { getTrack, tracks } from '../content/curriculum';
import { builtMastery, isMastered, isUnlocked } from '../lib/analytics';
import { useProgress } from '../lib/storage';
import type { Phase } from '../types';

const PHASES: { phase: Phase; note: string }[] = [
  { phase: 'Foundations', note: 'Start here' },
  { phase: 'Analyst core', note: 'Everything you need for a Data Analyst job' },
  { phase: 'Analyst+', note: 'Stand out in interviews' },
  { phase: 'Data science', note: 'After you are analyst-ready' },
  { phase: 'Career', note: 'Portfolio and interviews; build alongside everything else' },
];

export function Curriculum() {
  const p = useProgress();
  return (
    <div className="page">
      <header className="page-head">
        <h1>Curriculum</h1>
        <p className="muted">Ordered by impact on getting hired. Tracks marked <em>coming soon</em> are outlined so you can see the whole path.</p>
      </header>
      {PHASES.map(({ phase, note }) => (
        <section key={phase} className="phase">
          <h2>{phase} <span className="muted small">· {note}</span></h2>
          <div className="track-grid">
            {tracks.filter((t) => t.phase === phase).map((t) => {
              const b = builtMastery(p, t);
              return (
                <Link key={t.id} to={`/track/${t.id}`} className="card track-card">
                  <div className="row between">
                    <h3>{t.title}</h3>
                    {b.built ? <span className="tag ok">{b.built} lessons live</span> : <span className="tag subtle">Coming soon</span>}
                  </div>
                  <p className="small">{t.description}</p>
                  <p className="small muted"><strong>Why:</strong> {t.why}</p>
                  {t.certification && <p className="small"><span className="tag">Cert prep</span> {t.certification}</p>}
                  <div className="small muted">{b.mastered}/{b.total} lessons mastered</div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

export function TrackPage() {
  const { trackId } = useParams();
  const p = useProgress();
  const track = getTrack(trackId ?? '');
  if (!track) return <div className="page"><p>Track not found.</p></div>;
  return (
    <div className="page">
      <Link to="/curriculum" className="small">← Curriculum</Link>
      <header className="page-head">
        <h1>{track.title}</h1>
        <p>{track.description}</p>
        <p className="muted small"><strong>Why it matters:</strong> {track.why}</p>
        {track.certification && <p className="small"><span className="tag">Cert prep</span> {track.certification}</p>}
      </header>
      {track.modules.map((m, mi) => (
        <section key={m.id} className="card module">
          <div className="eyebrow">Module {mi + 1}</div>
          <h2>{m.title}</h2>
          <p className="muted small">{m.summary}</p>
          <ol className="lesson-list">
            {m.lessons.map((l) => {
              const lp = p.lessons[l.id];
              const mastered = isMastered(p, l.id);
              const unlocked = isUnlocked(p, l.id);
              return (
                <li key={l.id}>
                  <Link to={`/lesson/${l.id}`} className={`lesson-row ${!unlocked ? 'locked' : ''}`}>
                    <span className={`status-dot ${mastered ? 'done' : lp ? 'started' : ''}`} />
                    <span className="grow">{l.title}</span>
                    <span className="small muted">
                      {mastered ? `Mastered · best ${Math.round(lp!.bestScore * 100)}%${lp?.testedOut ? ' (tested out)' : ''}` : !unlocked ? 'Locked: test out or master the previous lesson' : lp ? `In progress${lp.bestScore ? ` · best ${Math.round(lp.bestScore * 100)}%` : ''}` : `${l.minutes} min`}
                    </span>
                  </Link>
                </li>
              );
            })}
            {m.plannedLessons?.map((t) => (
              <li key={t}>
                <div className="lesson-row planned">
                  <span className="status-dot" />
                  <span className="grow">{t}</span>
                  <span className="small muted">Coming soon</span>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
