import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, subDays } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip } from 'recharts';
import { useStore, todayISO, normalizeSets } from '../lib/storage';
import { EXERCISES, CATEGORY_LABELS } from '../data/exercises';
import type { ExerciseCategory } from '../data/exercises';
import type { ExerciseBlock, Workout } from '../lib/types';
import { MetricKeys } from '../lib/types';
import { e1RM } from '../lib/formulas';
import { SectionHeader } from '../components/SectionHeader';
import { Plus, Trash2, Copy, Timer } from 'lucide-react';

const parseNum = (s?: string): number | null => {
  if (!s) return null;
  const m = s.match(/\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
};

const categoryOf = (name: string): ExerciseCategory =>
  EXERCISES.find((e) => e.name.toLowerCase() === name.toLowerCase())?.category ?? 'strength';

export default function GymTracker() {
  const navigate = useNavigate();
  const workouts = useStore((s) => s.workouts);
  const sessions = useStore((s) => s.sessions);
  const addWorkout = useStore((s) => s.addWorkout);
  const deleteWorkout = useStore((s) => s.deleteWorkout);

  // readiness
  const [sleep, setSleep] = useState(4);
  const [soreness, setSoreness] = useState(3);
  const [stress, setStress] = useState(3);
  const [motivation, setMotivation] = useState(4);

  // logger
  const [title, setTitle] = useState('Today\'s session');
  const [date, setDate] = useState(todayISO());
  const [blocks, setBlocks] = useState<ExerciseBlock[]>([]);
  const [logSaved, setLogSaved] = useState(false);

  // rest timer
  const [timer, setTimer] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setTimer((t) => {
        if (t <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const readiness = Math.round((sleep + (6 - soreness) + (6 - stress) + motivation) / 4 * 10) / 10;
  const intensityAdvice =
    readiness >= 4
      ? 'You\u2019re ready to push. Progress the main lifts today.'
      : readiness >= 3
        ? 'Normal day. Hit your prescribed work as written.'
        : 'Recover. Scale volume or take a light session.';

  const addBlock = () =>
    setBlocks((b) => [
      ...b,
      { id: `nb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`, name: EXERCISES[0].name, sets: 3, reps: '5', load: '', rpe: '7' },
    ]);

  const updateBlock = (id: string, patch: Partial<ExerciseBlock>) =>
    setBlocks((b) => b.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const removeBlock = (id: string) => setBlocks((b) => b.filter((x) => x.id !== id));

  const repeatLast = () => {
    const last = [...workouts].sort((a, b) => b.date.localeCompare(a.date))[0];
    if (last) {
      setTitle(last.title);
      setBlocks(
        last.blocks.map((b) => ({
          ...b,
          id: `nb-${Math.random().toString(36).slice(2, 8)}`,
          sets: normalizeSets(b.sets),
        })),
      );
    }
  };

  const saveWorkout = () => {
    const clean = blocks.filter((b) => b.name.trim());
    if (clean.length === 0) return;
    const w: Workout = {
      id: `wk-${Date.now().toString(36)}`,
      date,
      title: title.trim() || 'Workout',
      blocks: clean,
      readiness,
      notes: `Readiness ${readiness}/5`,
    };
    addWorkout(w);
    setBlocks([]);
    setLogSaved(true);
    setTimeout(() => setLogSaved(false), 2000);
  };

  // PRs
  const prs = useMemo(() => {
    let heaviest = 0;
    let heaviestName = '';
    let mostReps = 0;
    let mostRepsName = '';
    let bestE1rm = 0;
    let bestE1rmName = '';
    for (const w of workouts) {
      for (const b of w.blocks) {
        const wt = parseNum(b.load);
        const reps = parseNum(b.reps);
        if (wt !== null && wt > heaviest) {
          heaviest = wt;
          heaviestName = b.name;
        }
        if (reps !== null && reps > mostReps) {
          mostReps = reps;
          mostRepsName = b.name;
        }
        if (wt !== null && reps !== null && wt > 0 && reps > 0) {
          const e = e1RM(wt, reps);
          if (e > bestE1rm) {
            bestE1rm = e;
            bestE1rmName = b.name;
          }
        }
      }
    }
    let highestJump = 0;
    let bestRsi = 0;
    for (const s of sessions) {
      const jh = s.metrics[MetricKeys.jumpHeightCm];
      if (jh !== undefined && jh > highestJump) highestJump = jh;
      const rsi = s.metrics[MetricKeys.rsi];
      if (rsi !== undefined && rsi > bestRsi) bestRsi = rsi;
    }
    return { heaviest, heaviestName, mostReps, mostRepsName, bestE1rm, bestE1rmName, highestJump, bestRsi };
  }, [workouts, sessions]);

  // volume by category (sets)
  const volume = useMemo(() => {
    const map: Record<string, number> = {};
    for (const w of workouts) {
      for (const b of w.blocks) {
        const cat = categoryOf(b.name);
        map[cat] = (map[cat] ?? 0) + (b.sets ?? 1);
      }
    }
    return (Object.keys(CATEGORY_LABELS) as ExerciseCategory[])
      .filter((c) => map[c])
      .map((c) => ({ name: CATEGORY_LABELS[c], sets: map[c] }));
  }, [workouts]);

  // streak
  const streak = useMemo(() => {
    const days = new Set(workouts.map((w) => w.date));
    let count = 0;
    let d = new Date();
    if (!days.has(format(d, 'yyyy-MM-dd'))) d = subDays(d, 1);
    while (days.has(format(d, 'yyyy-MM-dd'))) {
      count++;
      d = subDays(d, 1);
    }
    return count;
  }, [workouts]);

  const last7 = useMemo(() => {
    const days = new Set(workouts.map((w) => w.date));
    return Array.from({ length: 7 }, (_, i) => {
      const d = subDays(new Date(), 6 - i);
      return { label: format(d, 'EEE')[0], done: days.has(format(d, 'yyyy-MM-dd')) };
    });
  }, [workouts]);

  return (
    <div className="max-w-[1069px] mx-auto px-4 md:px-0 pb-[112px] pt-section">
      <SectionHeader eyebrow="Gym tracker" title="Log the work." intro="Local-first. No account, no cloud." />

      {/* readiness + timer */}
      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-md border border-hairline p-6">
          <p className="type-mono text-ink-eyebrow mb-4">Readiness check-in</p>
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'Sleep', v: sleep, set: setSleep },
              { label: 'Soreness', v: soreness, set: setSoreness },
              { label: 'Stress', v: stress, set: setStress },
              { label: 'Motivation', v: motivation, set: setMotivation },
            ].map((m) => (
              <div key={m.label} className="text-center">
                <p className="type-body-sm text-ink-muted mb-1">{m.label}</p>
                <div className="flex flex-col items-center gap-1">
                  {[5, 4, 3, 2, 1].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => m.set(n)}
                      aria-label={`${m.label} ${n}`}
                      className={`w-8 h-8 rounded-full type-tab ${m.v >= n ? 'bg-primary text-on-primary' : 'bg-track text-ink-inactive'}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="type-body-sm text-ink-soft mt-4">
            Readiness <span className="text-ink">{readiness}</span>/5 — {intensityAdvice}
          </p>
        </div>

        <div className="rounded-md border border-hairline p-6 flex flex-col items-center justify-center">
          <Timer size={20} strokeWidth={1.5} className="text-ink-inactive mb-2" />
          <p className="type-heading-md text-ink tabular-nums">
            {Math.floor(timer / 60)}:{String(timer % 60).padStart(2, '0')}
          </p>
          <div className="flex gap-2 mt-4">
            {[60, 90, 120, 180].map((s) => (
              <button key={s} type="button" onClick={() => { setTimer(s); setTimerRunning(false); }} className="h-[38px] px-3 rounded-full border border-hairline type-tab text-ink-inactive hover:border-ink">
                {s}s
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setTimerRunning((r) => !r)}
            className="mt-4 h-[50px] px-6 rounded-md type-button text-on-primary bg-primary"
          >
            {timerRunning ? 'Pause' : 'Start'}
          </button>
          <p className="type-body-sm text-ink-subtle mt-3">Best-effort countdown; keeps the screen awake while visible.</p>
        </div>
      </div>

      {/* streak + calendar */}
      <div className="mt-6 rounded-md border border-hairline p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="type-mono text-ink-eyebrow">Streak</p>
          <p className="type-heading-md text-ink">{streak} day{streak === 1 ? '' : 's'}</p>
        </div>
        <div className="flex items-center gap-2">
          {last7.map((d, i) => (
            <div key={i} className="text-center">
              <span className={`w-9 h-9 rounded-full inline-flex items-center justify-center type-tab ${d.done ? 'bg-primary text-on-primary' : 'bg-track text-ink-inactive'}`}>
                {d.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* logger */}
      <div className="mt-10 rounded-md border border-hairline p-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <p className="type-mono text-ink-eyebrow">Log a workout</p>
          <button type="button" onClick={repeatLast} className="h-[38px] px-3 rounded-full border border-hairline type-tab text-ink-inactive hover:border-ink inline-flex items-center gap-1">
            <Copy size={14} strokeWidth={1.5} /> Repeat last
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="h-[50px] px-3 rounded-md border border-hairline type-body" placeholder="Workout title" />
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-[50px] px-3 rounded-md border border-hairline type-body" />
          <div />
        </div>

        <div className="mt-4 space-y-3">
          {blocks.map((b) => (
            <div key={b.id} className="grid grid-cols-[1fr] sm:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] gap-2 items-center">
              <select value={b.name} onChange={(e) => updateBlock(b.id, { name: e.target.value })} className="h-[46px] px-2 rounded-md border border-hairline type-body-sm">
                {EXERCISES.map((ex) => (
                  <option key={ex.id} value={ex.name}>{ex.name}</option>
                ))}
              </select>
              <input
                value={b.sets ?? ''}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  updateBlock(b.id, {
                    sets: Number.isFinite(n) && n >= 1 ? Math.min(100, Math.round(n)) : undefined,
                  });
                }}
                className="h-[46px] px-2 rounded-md border border-hairline type-body-sm"
                placeholder="Sets"
                inputMode="numeric"
              />
              <input value={b.reps ?? ''} onChange={(e) => updateBlock(b.id, { reps: e.target.value })} className="h-[46px] px-2 rounded-md border border-hairline type-body-sm" placeholder="Reps" />
              <input value={b.load ?? ''} onChange={(e) => updateBlock(b.id, { load: e.target.value })} className="h-[46px] px-2 rounded-md border border-hairline type-body-sm" placeholder="Load" />
              <input value={b.rpe ?? ''} onChange={(e) => updateBlock(b.id, { rpe: e.target.value })} className="h-[46px] px-2 rounded-md border border-hairline type-body-sm" placeholder="RPE" />
              <button type="button" onClick={() => removeBlock(b.id)} aria-label="Remove exercise" className="h-[46px] w-[46px] rounded-md border border-hairline text-ink-inactive hover:border-ink inline-flex items-center justify-center">
                <Trash2 size={16} strokeWidth={1.5} />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-3">
          <button type="button" onClick={addBlock} className="h-[50px] px-5 rounded-md border border-ink type-button-link text-ink hover:bg-ink hover:text-on-primary transition-colors inline-flex items-center gap-2">
            <Plus size={16} strokeWidth={1.5} /> Add exercise
          </button>
          <button type="button" onClick={saveWorkout} className="h-[50px] px-6 rounded-md type-button text-on-primary bg-primary">
            {logSaved ? 'Saved ✓' : 'Save workout'}
          </button>
        </div>
      </div>

      {/* recent workouts */}
      <div className="mt-10">
        <p className="type-mono text-ink-eyebrow mb-4">Recent workouts ({workouts.length})</p>
        <div className="border-t border-hairline">
          {[...workouts].sort((a, b) => b.date.localeCompare(a.date)).map((w) => (
            <div key={w.id} className="py-4 border-b border-hairline flex items-start justify-between gap-4">
              <div>
                <p className="type-title text-ink">{w.title}</p>
                <p className="type-body-sm text-ink-muted">
                  {w.date}
                  {w.readiness ? ` · readiness ${w.readiness}/5` : ''}
                </p>
                <ul className="mt-2 space-y-1">
                  {w.blocks.map((b) => (
                    <li key={b.id} className="type-body-sm text-ink-soft">
                      {b.name} — {b.sets ?? ''}×{b.reps ?? ''}
                      {b.load ? ` @ ${b.load}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
              <button type="button" onClick={() => deleteWorkout(w.id)} aria-label="Delete workout" className="h-[38px] w-[38px] rounded-md border border-hairline text-ink-inactive hover:border-ink inline-flex items-center justify-center shrink-0">
                <Trash2 size={15} strokeWidth={1.5} />
              </button>
            </div>
          ))}
          {workouts.length === 0 ? (
            <p className="type-body-sm text-ink-muted py-6">No workouts yet. Log one above or send a program session over.</p>
          ) : null}
        </div>
      </div>

      {/* PRs */}
      <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-md border border-hairline p-4">
          <p className="type-mono text-ink-eyebrow">Heaviest lift</p>
          <p className="type-title text-ink mt-2">{prs.heaviestName ? `${prs.heaviest} kg` : '—'}</p>
          <p className="type-body-sm text-ink-muted">{prs.heaviestName}</p>
        </div>
        <div className="rounded-md border border-hairline p-4">
          <p className="type-mono text-ink-eyebrow">Most reps</p>
          <p className="type-title text-ink mt-2">{prs.mostRepsName ? `${prs.mostReps}` : '—'}</p>
          <p className="type-body-sm text-ink-muted">{prs.mostRepsName}</p>
        </div>
        <div className="rounded-md border border-hairline p-4">
          <p className="type-mono text-ink-eyebrow">Best e1RM</p>
          <p className="type-title text-ink mt-2">{prs.bestE1rmName ? `${Math.round(prs.bestE1rm)} kg` : '—'}</p>
          <p className="type-body-sm text-ink-muted">{prs.bestE1rmName}</p>
        </div>
        <div className="rounded-md border border-hairline p-4">
          <p className="type-mono text-ink-eyebrow">Best jump / RSI</p>
          <p className="type-title text-ink mt-2">
            {prs.highestJump > 0 ? `${prs.highestJump.toFixed(1)} cm` : '—'}
            {prs.bestRsi > 0 ? ` · ${prs.bestRsi.toFixed(2)}` : ''}
          </p>
        </div>
      </div>

      {/* volume chart */}
      {volume.length > 0 ? (
        <div className="mt-10 rounded-md border border-hairline p-6">
          <p className="type-mono text-ink-eyebrow mb-4">Volume by category (sets)</p>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={volume} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.10)" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#a3a3a3', fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: '#a3a3a3', fontSize: 12 }} allowDecimals={false} />
                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ borderRadius: 12, border: '1px solid rgba(255,255,255,0.12)', fontSize: 14, background: '#1a1a1a', color: '#ffffff' }} />
                <Bar dataKey="sets" fill="#dafa9c" radius={[4, 4, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : null}

      <button type="button" onClick={() => navigate('/data')} className="mt-8 h-[50px] px-6 rounded-md border border-ink type-button-link text-ink hover:bg-ink hover:text-on-primary transition-colors">
        Export your data
      </button>
    </div>
  );
}
