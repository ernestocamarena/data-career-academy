import { Widget, WIDGET_IDS, WIDGETS } from '../components/widgets';

/** All interactive statistics tools on one page (also embedded in lessons via `Lesson.widgets`). */
export function WidgetGallery() {
  return (
    <div className="page">
      <header className="page-head">
        <h1>Interactive tools</h1>
        <p className="muted">Hands-on statistics simulations. Lessons embed the relevant ones; you can also use them here any time.</p>
        <ul className="small w-toc">
          {WIDGET_IDS.map((id) => <li key={id}><a href={`#w-${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`w-${id}`)?.scrollIntoView({ behavior: 'smooth' }); }}>{WIDGETS[id].title}</a></li>)}
        </ul>
      </header>
      {WIDGET_IDS.map((id) => <div key={id} id={`w-${id}`}><Widget id={id} /></div>)}
    </div>
  );
}
