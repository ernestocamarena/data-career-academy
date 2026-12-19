import { useEffect, useRef, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { addStudySeconds, useProgress } from '../lib/storage';
import { dueCards } from '../lib/analytics';

/** Counts study time while the tab is visible and you've interacted in the last 3 minutes. */
function useStudyTimer() {
  const lastActive = useRef(Date.now());
  useEffect(() => {
    const mark = () => (lastActive.current = Date.now());
    const evs = ['mousemove', 'keydown', 'scroll', 'click', 'touchstart'];
    evs.forEach((e) => window.addEventListener(e, mark, { passive: true }));
    const TICK = 15;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - lastActive.current < 3 * 60 * 1000) addStudySeconds(TICK);
    }, TICK * 1000);
    return () => {
      evs.forEach((e) => window.removeEventListener(e, mark));
      window.clearInterval(id);
    };
  }, []);
}

export function Layout({ children }: { children: ReactNode }) {
  useStudyTimer();
  const p = useProgress();
  const due = dueCards(p).length;
  const openMistakes = Object.values(p.mistakes).filter((m) => !m.resolved).length;
  const link = ({ isActive }: { isActive: boolean }) => (isActive ? 'nav-link active' : 'nav-link');
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="logo">▦</div>
          <div>
            <div className="brand-name">Data Career Academy</div>
            <div className="brand-sub">Analyst → Scientist</div>
          </div>
        </div>
        <nav>
          <NavLink to="/" end className={link}>Dashboard</NavLink>
          <NavLink to="/curriculum" className={link}>Curriculum</NavLink>
          <NavLink to="/review" className={link}>
            Review {due > 0 && <span className="badge">{due}</span>}
          </NavLink>
          <NavLink to="/mistakes" className={link}>
            Mistake journal {openMistakes > 0 && <span className="badge subtle">{openMistakes}</span>}
          </NavLink>
          <div className="nav-section">Practice</div>
          <NavLink to="/sandbox" className={link}>SQL sandbox</NavLink>
          <NavLink to="/python" className={link}>Python sandbox</NavLink>
          <NavLink to="/datasets" className={link}>Datasets</NavLink>
          <NavLink to="/widgets" className={link}>Interactive tools</NavLink>
          <div className="nav-section">You</div>
          <NavLink to="/notes" className={link}>My explanations</NavLink>
          <NavLink to="/settings" className={link}>Settings & backup</NavLink>
        </nav>
        <div className="sidebar-foot small muted">Progress is saved in this browser. Back it up from Settings.</div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
