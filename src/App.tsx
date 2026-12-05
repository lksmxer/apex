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

function AppHeader() {
  return (
    <header className="sticky top-0 z-40 bg-canvas/90 backdrop-blur border-b border-hairline-bar">
      <div className="max-w-[1069px] mx-auto px-4 h-[56px] flex items-center justify-between gap-4">
        <NavLink to="/" className="type-body font-medium text-ink shrink-0">
          APEX
        </NavLink>
        <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          <NavLink
            to="/athlete"
            className={({ isActive }) =>
              `shrink-0 px-3 h-[38px] inline-flex items-center rounded-full type-tab ${
                isActive ? 'bg-primary text-on-primary' : 'text-ink-inactive hover:text-ink-soft'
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
                `shrink-0 px-3 h-[38px] inline-flex items-center rounded-full type-tab ${
                  isActive ? 'bg-primary text-on-primary' : 'text-ink-inactive hover:text-ink-soft'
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
    <>
      {!isLanding ? <AppHeader /> : null}
      <AnimatedRoutes />
    </>
  );
}

export default function App() {
  return (
    <HashRouter>
      <ScrollToTop />
      <div className="min-h-screen bg-canvas text-ink">
        <Shell />
      </div>
    </HashRouter>
  );
}
