import { HashRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import Landing from './pages/Landing';
import AthleteProfile from './pages/AthleteProfile';
import JumpLab from './pages/JumpLab';
import TestRunner from './pages/TestRunner';
import Results from './pages/Results';
import Program from './pages/Program';
import SpikeLab from './pages/SpikeLab';
import GymTracker from './pages/GymTracker';
import DataSettings from './pages/DataSettings';

const NAV = [
  { to: '/lab', label: 'Lab' },
  { to: '/results', label: 'Results' },
  { to: '/program', label: 'Program' },
  { to: '/spike', label: 'Spike' },
  { to: '/gym', label: 'Gym' },
  { to: '/data', label: 'Data' },
];

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Mark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="text-primary shrink-0">
      <rect x="2" y="2.5" width="20" height="5.5" rx="2.75" fill="currentColor" />
      <rect x="2" y="9.25" width="14" height="5.5" rx="2.75" fill="currentColor" />
      <rect x="2" y="16" width="8" height="5.5" rx="2.75" fill="currentColor" />
    </svg>
  );
}

function AppHeader() {
  return (
    <header className="sticky top-0 z-40 bg-canvas/95 backdrop-blur border-b border-hairline-bar">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-[60px] flex items-center justify-between gap-4">
        <NavLink to="/" className="inline-flex items-center gap-2 shrink-0" aria-label="APEX home">
          <Mark />
          <span className="type-body font-medium text-ink tracking-[0.04em]">APEX</span>
        </NavLink>
        <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar" aria-label="Main">
          <NavLink
            to="/athlete"
            className={({ isActive }) =>
              `shrink-0 px-3.5 h-[36px] inline-flex items-center rounded-full type-tab transition-colors ${
                isActive ? 'bg-primary text-on-primary' : 'text-ink-inactive hover:text-ink'
              }`
            }
          >
            Athlete
          </NavLink>
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `shrink-0 px-3.5 h-[36px] inline-flex items-center rounded-full type-tab transition-colors ${
                  isActive ? 'bg-primary text-on-primary' : 'text-ink-inactive hover:text-ink'
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}

function Page({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? undefined : { opacity: 0, y: -10 }}
      transition={{ duration: reduce ? 0 : 0.3, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  const reduce = useReducedMotion();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={reduce ? 'static' : location.pathname}>
        <Route path="/" element={<Page><Landing /></Page>} />
        <Route path="/athlete" element={<Page><AthleteProfile /></Page>} />
        <Route path="/lab" element={<Page><JumpLab /></Page>} />
        <Route path="/lab/:testId" element={<Page><TestRunner /></Page>} />
        <Route path="/results" element={<Page><Results /></Page>} />
        <Route path="/program" element={<Page><Program /></Page>} />
        <Route path="/spike" element={<Page><SpikeLab /></Page>} />
        <Route path="/gym" element={<Page><GymTracker /></Page>} />
        <Route path="/data" element={<Page><DataSettings /></Page>} />
        <Route path="*" element={<Page><Landing /></Page>} />
      </Routes>
    </AnimatePresence>
  );
}

function Shell() {
  const location = useLocation();
  const isLanding = location.pathname === '/';
  return (
    <div className={isLanding ? '' : 'min-h-screen bg-canvas text-ink'}>
      {!isLanding ? <AppHeader /> : null}
      <AnimatedRoutes />
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <ScrollToTop />
      <Shell />
    </HashRouter>
  );
}
