import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getLesson, trackLessons } from '../content/curriculum';
import { QuestionCard } from '../components/QuestionCard';
import { Downloads } from '../components/Downloads';
import { Widget } from '../components/widgets';
import { PyCell } from '../components/Python';
import { isUnlocked } from '../lib/analytics';
import { Markdown } from '../lib/markdown';
import { MASTERY, recordQuizAttempt, saveReflection, touchLesson, useProgress } from '../lib/storage';
import type { Lesson } from '../types';

type Tab = 'learn' | 'practice' | 'quiz' | 'wrap';

const KIND_LABEL = { video: 'Video', reading: 'Reading', practice: 'Practice', docs: 'Docs' };

export function LessonPage() {
  const { lessonId } = useParams();
  const ref = getLesson(lessonId ?? '');
  const p = useProgress();
  const [tab, setTab] = useState<Tab>('learn');

  useEffect(() => {
    setTab('learn');
    window.scrollTo(0, 0);
  }, [lessonId]);

  if (!ref) return <div className="page"><p>Lesson not found.</p></div>;
  const { lesson, track } = ref;
  const lp = p.lessons[lesson.id];
  const unlocked = isUnlocked(p, lesson.id);
  const lessons = trackLessons(track);
  const next = lessons[ref.index + 1];
  const prev = lessons[ref.index - 1];

  const tabs: { id: Tab; label: string; hidden?: boolean }[] = [
    { id: 'learn', label: '1 · Learn' },
    { id: 'practice', label: `2 · Practice${lesson.practice.length ? ` (${lp?.practiceDone.length ?? 0}/${lesson.practice.length})` : ''}`, hidden: lesson.practice.length === 0 },
    { id: 'quiz', label: `3 · Mastery quiz${lp?.bestScore ? ` · ${Math.round(lp.bestScore * 100)}%` : ''}` },
    { id: 'wrap', label: '4 · Wrap-up' },
  ];

  const go = (t: Tab) => {
    if (t !== 'learn' || lp) touchLesson(lesson.id);
    setTab(t);
    window.scrollTo(0, 0);
  };

  return (
    <div className="page lesson">
      <div className="crumbs small">
        <Link to="/curriculum">Curriculum</Link> / <Link to={`/track/${track.id}`}>{track.title}</Link> / {track.modules[ref.moduleIndex].title}
      </div>
      <header className="page-head">
        <h1>{lesson.title}</h1>
        <p className="muted small">
          About {lesson.minutes} min · {lesson.quiz.length} quiz questions
          {lp?.status === 'mastered' && <span className="tag ok ml">Mastered</span>}
        </p>
      </header>

      {!unlocked && (
        <div className="callout warn">
          <strong>This lesson is locked.</strong> Master <Link to={`/lesson/${prev?.id}`}>{prev?.title}</Link> first, or, if you already know this material,{' '}
          <button className="link" onClick={() => go('quiz')}>test out with the mastery quiz</button>.
        </div>
      )}

      <div className="tabs">
        {tabs.filter((t) => !t.hidden).map((t) => (
          <button key={t.id} className={`tab ${tab === t.id ? 'on' : ''}`} onClick={() => go(t.id)}>{t.label}</button>
        ))}
      </div>

      {tab === 'learn' && <LearnTab lesson={lesson} onNext={() => go(lesson.practice.length ? 'practice' : 'quiz')} onTestOut={() => go('quiz')} />}

      {tab === 'practice' && (
        <div>
          <div className="callout">
            Hands-on practice: unlimited attempts, hints and solutions. Only your <em>first</em> attempt counts toward your stats, so give each one a real try before peeking.
          </div>
          {lesson.downloads && <Downloads tables={lesson.downloads} />}
          {lesson.practice.map((q, i) => (
            <QuestionCard key={q.id} q={q} mode="practice" lessonId={lesson.id} trackId={track.id} number={i + 1} />
          ))}
          <div className="row end"><button className="btn primary" onClick={() => go('quiz')}>Take the mastery quiz →</button></div>
        </div>
      )}

      {tab === 'quiz' && <QuizRunner key={lesson.id} lesson={lesson} trackId={track.id} testOut={!lp || lp.practiceDone.length === 0} onWrap={() => go('wrap')} />}

      {tab === 'wrap' && (
        <WrapTab lesson={lesson} reflection={lp?.reflection ?? ''} mastered={lp?.status === 'mastered'} nextId={next?.id} nextTitle={next?.title} trackId={track.id} />
      )}
    </div>
  );
}

function LearnTab({ lesson, onNext, onTestOut }: { lesson: Lesson; onNext: () => void; onTestOut: () => void }) {
  return (
    <div>
      <section className="card">
        <div className="eyebrow">You will be able to</div>
        <ul className="objectives">{lesson.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
        <p className="small muted">Already comfortable with all of these? <button className="link" onClick={onTestOut}>Test out with the quiz</button>.</p>
      </section>
      <article className="card prose"><LessonBody text={lesson.body} /></article>
      {lesson.widgets?.map((id) => <Widget key={id} id={id} />)}
      {lesson.downloads && <Downloads tables={lesson.downloads} />}
      {lesson.resources.length > 0 && (
        <section className="card">
          <div className="eyebrow">Free resources (optional)</div>
          <ul className="resources">
            {lesson.resources.map((r) => (
              <li key={r.url}>
                <span className={`tag kind-${r.kind}`}>{KIND_LABEL[r.kind]}</span>
                <a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a>
                {r.note && <span className="small muted"> · {r.note}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="row end"><button className="btn primary" onClick={onNext}>Next: hands-on practice →</button></div>
    </div>
  );
}

function QuizRunner({ lesson, trackId, testOut, onWrap }: { lesson: Lesson; trackId: string; testOut: boolean; onWrap: () => void }) {
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [answered, setAnswered] = useState(false);
  const [finished, setFinished] = useState(false);
  const total = lesson.quiz.length;
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!started || finished || !lesson.timedMinutes) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [started, finished, lesson.timedMinutes]);

  if (!started) {
    return (
      <div className="card">
        <h2>Mastery quiz</h2>
        {lesson.timedMinutes && <p className="callout warn">⏱ Timed: aim to finish in <strong>{lesson.timedMinutes} minutes</strong>, like a real screen. The timer is a guide; you can finish if you go over.</p>}
        <p>{total} questions. Score <strong>{Math.round(MASTERY * 100)}%</strong> or higher to master this lesson and unlock the next one.</p>
        <ul className="small">
          <li>Each question asks how sure you are. Be honest: it sets when the question comes back for review.</li>
          <li>One attempt per question; you'll see the explanation right after.</li>
          <li>Every question joins your spaced-repetition review queue.</li>
        </ul>
        <button className="btn primary" onClick={() => { setStarted(true); setStartedAt(Date.now()); setNow(Date.now()); }}>Start quiz</button>
      </div>
    );
  }

  if (finished) {
    const score = results.filter(Boolean).length / total;
    const passed = score >= MASTERY;
    return (
      <div className={`card result-card ${passed ? 'pass' : 'fail'}`}>
        <div className="big-score">{Math.round(score * 100)}%</div>
        <h2>{passed ? 'Lesson mastered!' : 'Not mastered yet'}</h2>
        {lesson.timedMinutes && <p className="muted">Time: {Math.floor((now - startedAt) / 60000)} min {Math.floor(((now - startedAt) / 1000) % 60)} s (target {lesson.timedMinutes} min)</p>}
        <p>
          {passed
            ? 'Nice work. These questions will come back in your review queue over the coming days and weeks.'
            : `You need ${Math.round(MASTERY * 100)}%. Redo the practice exercises (especially the concepts you missed), then retake the quiz. Your missed questions are in the Mistake journal.`}
        </p>
        <div className="row gap">
          {!passed && <button className="btn" onClick={() => { setStarted(false); setI(0); setResults([]); setFinished(false); setAnswered(false); }}>Retake quiz</button>}
          <button className="btn primary" onClick={onWrap}>Wrap-up & explain it back →</button>
        </div>
      </div>
    );
  }

  const q = lesson.quiz[i];
  return (
    <div>
      <div className="quiz-progress">
        <span className="small muted">Question {i + 1} of {total}</span>
        {lesson.timedMinutes && <Countdown ms={lesson.timedMinutes * 60000 - (now - startedAt)} />}
        <div className="bar"><div className="bar-fill accent" style={{ width: `${(i / total) * 100}%` }} /></div>
      </div>
      <QuestionCard
        key={q.id}
        q={q}
        mode="quiz"
        lessonId={lesson.id}
        trackId={trackId}
        number={i + 1}
        onDone={(c) => {
          setResults((r) => [...r, c]);
          setAnswered(true);
        }}
      />
      {answered && (
        <div className="row end">
          <button
            className="btn primary"
            onClick={() => {
              if (i + 1 >= total) {
                const score = results.filter(Boolean).length / total;
                recordQuizAttempt(lesson.id, score, testOut);
                setFinished(true);
              } else {
                setI(i + 1);
                setAnswered(false);
                window.scrollTo(0, 0);
              }
            }}
          >
            {i + 1 >= total ? 'See results' : 'Next question →'}
          </button>
        </div>
      )}
    </div>
  );
}

function WrapTab({ lesson, reflection, mastered, nextId, nextTitle, trackId }: { lesson: Lesson; reflection: string; mastered: boolean; nextId?: string; nextTitle?: string; trackId: string }) {
  const [text, setText] = useState(reflection);
  const [saved, setSaved] = useState(false);
  return (
    <div>
      <section className="card">
        <div className="eyebrow">Learning summary</div>
        <ul className="takeaways">{lesson.takeaways.map((t) => <li key={t}><Markdown text={t} inline /></li>)}</ul>
        {lesson.tips && lesson.tips.length > 0 && (
          <>
            <div className="eyebrow mt">Tips</div>
            <ul>{lesson.tips.map((t) => <li key={t}><Markdown text={t} inline /></li>)}</ul>
          </>
        )}
      </section>
      <section className="card">
        <div className="eyebrow">Explain it back</div>
        <p><Markdown text={lesson.reflection} inline /></p>
        <p className="small muted">Write as if teaching a friend who has never seen this. If you get stuck, that is exactly what to review.</p>
        <textarea className="reflection" rows={6} value={text} onChange={(e) => { setText(e.target.value); setSaved(false); }} placeholder="In my own words…" />
        <div className="row gap">
          <button className="btn primary" disabled={!text.trim()} onClick={() => { saveReflection(lesson.id, text.trim()); setSaved(true); }}>Save explanation</button>
          {saved && <span className="small ok-text">Saved to My explanations</span>}
        </div>
      </section>
      <div className="row between">
        <Link to={`/track/${trackId}`} className="btn ghost">Back to track</Link>
        {nextId && (mastered ? <Link to={`/lesson/${nextId}`} className="btn primary">Next lesson: {nextTitle} →</Link> : <span className="small muted">Master the quiz to unlock the next lesson.</span>)}
      </div>
    </div>
  );
}

function Countdown({ ms }: { ms: number }) {
  const over = ms < 0;
  const a = Math.abs(ms);
  const m = Math.floor(a / 60000);
  const sec = Math.floor((a / 1000) % 60);
  return <span className={`small countdown ${over ? 'over' : ''}`}>⏱ {over ? '+' : ''}{m}:{String(sec).padStart(2, '0')}{over ? ' over' : ' left'}</span>;
}

/** Lesson markdown, with ```pyrun fences turned into runnable Python cells. */
function LessonBody({ text }: { text: string }) {
  const parts = text.split(/```pyrun\n([\s\S]*?)```/);
  return <>{parts.map((p, i) => (i % 2 ? <PyCell key={i} code={p.replace(/\n+$/, '')} /> : <Markdown key={i} text={p} />))}</>;
}
