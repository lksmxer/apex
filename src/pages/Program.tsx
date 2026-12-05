import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../lib/storage';
import { collectDeficitMetrics, runDeficitAnalysis } from '../lib/deficitEngine';
import { generateProgram, programFocusLabel } from '../lib/programGenerator';
import type { ExerciseBlock, Session, Workout } from '../lib/types';
import { SectionHeader } from '../components/SectionHeader';
import BottomActionBar from '../components/BottomActionBar';
import { Dumbbell } from 'lucide-react';

const WEEK_THEME_LABEL: Record<string, string> = {
  accumulation: 'Accumulation',
  intensification: 'Intensification',
  realization: 'Realization',
  deload: 'Deload',
};

export default function Program() {
  const navigate = useNavigate();
  const athlete = useStore((s) => s.athlete);
  const sessions = useStore((s) => s.sessions);
  const program = useStore((s) => s.program);
  const setProgram = useStore((s) => s.setProgram);
  const addWorkout = useStore((s) => s.addWorkout);

  const [days, setDays] = useState(program ? program.weeks[0].sessions.length : 3);
  const [equipment, setEquipment] = useState<'bodyweight' | 'basic gym' | 'full gym'>('full gym');
  const [blockLength, setBlockLength] = useState<4 | 6 | 8>(6);

  const focus = useMemo(() => {
    const m = collectDeficitMetrics(sessions, athlete);
    const r = runDeficitAnalysis(m);
    if (!r.primary || r.primary.id === 'none') return ['none'];
    return [r.primary.id, ...r.secondary.map((d) => d.id)].slice(0, 2);
  }, [sessions, athlete]);

  const generate = () => {
    if (!athlete) return;
    const p = generateProgram({
      sport: athlete.sport,
      position: athlete.position,
      experience: athlete.experience,
      daysPerWeek: days,
      equipment,
      deficitIds: focus,
      blockLength,
      athleteName: athlete.name,
    });
    setProgram(p);
  };

  const sendToGym = (s: Session) => {
    const workout: Workout = {
      id: `wk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      date: new Date().toISOString().slice(0, 10),
      title: s.title,
      blocks: s.blocks.map((b) => ({ ...b })),
      notes: `From program: ${programFocusLabel(focus)}`,
    };
    addWorkout(workout);
    navigate('/gym');
  };

  if (!athlete) {
    return (
      <div className="max-w-[660px] mx-auto px-4 md:px-0 pb-[112px] pt-section text-center">
        <SectionHeader eyebrow="Program" title="Set up your profile first." />
        <button type="button" onClick={() => navigate('/athlete')} className="mt-8 h-[60px] px-6 rounded-md type-button text-on-primary bg-primary">
          Set up profile
        </button>
      </div>
    );
  }

  const seg = <T extends string | number>(
    options: { value: T; label: string }[],
    current: T,
    set: (v: T) => void,
  ) => (
    <div className="flex items-center gap-1 rounded-full bg-toggle p-1 w-fit flex-wrap">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => set(o.value)}
          className={`h-[38px] px-4 rounded-full type-tab ${
            current === o.value ? 'bg-primary text-on-primary' : 'text-ink-inactive'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="max-w-[1069px] mx-auto px-4 md:px-0 pb-40 sm:pb-[112px] pt-section">
      <SectionHeader
        eyebrow="Program"
        title="Train the fix."
        intro={`Focus: ${programFocusLabel(focus)}. Adjust and generate a block, then send sessions to the gym tracker.`}
      />

      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-2">
          <p className="type-body-sm text-ink-soft">Days per week</p>
          {seg(
            [2, 3, 4, 5].map((d) => ({ value: d, label: `${d}` })),
            days,
            setDays,
          )}
        </div>
        <div className="space-y-2">
          <p className="type-body-sm text-ink-soft">Equipment</p>
          {seg(
            [
              { value: 'bodyweight', label: 'Bodyweight' },
              { value: 'basic gym', label: 'Basic gym' },
              { value: 'full gym', label: 'Full gym' },
            ] as { value: 'bodyweight' | 'basic gym' | 'full gym'; label: string }[],
            equipment,
            setEquipment,
          )}
        </div>
        <div className="space-y-2">
          <p className="type-body-sm text-ink-soft">Block length</p>
          {seg(
            [4, 6, 8].map((d) => ({ value: d as 4 | 6 | 8, label: `${d} weeks` })),
            blockLength,
            setBlockLength,
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={generate}
        className="mt-6 h-[60px] px-6 rounded-md type-button text-on-primary bg-primary hover:opacity-90 transition-opacity"
      >
        {program ? 'Regenerate program' : 'Generate program'}
      </button>

      {program ? (
        <div className="mt-10">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="type-heading-md text-ink-soft">{program.title}</h3>
          </div>

          {program.notes.map((n) => (
            <p key={n} className="type-body-sm text-ink-muted mt-2 max-w-[660px]">
              {n}
            </p>
          ))}

          <div className="mt-8 space-y-10">
            {program.weeks.map((w) => (
              <div key={w.index}>
                <div className="flex items-center gap-3 mb-4">
                  <span className="type-mono text-ink-eyebrow">Week {w.index}</span>
                  <span className="type-body-sm text-ink-subtle">{WEEK_THEME_LABEL[w.theme]}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {w.sessions.map((s) => (
                    <div key={s.id} className="rounded-md border border-hairline p-6 flex flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="type-mono text-ink-eyebrow">{s.dayLabel}</p>
                          <h4 className="type-title text-ink mt-1">{s.title}</h4>
                        </div>
                        <span className="type-body-sm text-ink-subtle shrink-0">{s.estimatedMinutes} min</span>
                      </div>
                      <p className="type-body-sm text-ink-muted mt-2">{s.intent}</p>
                      <ul className="mt-4 space-y-2 flex-1">
                        {s.blocks.map((b: ExerciseBlock) => (
                          <li key={b.id} className="type-body-sm text-ink-soft flex justify-between gap-3">
                            <span>{b.name}</span>
                            <span className="text-ink-subtle shrink-0">
                              {b.sets ? `${b.sets}×${b.reps ?? ''}` : b.reps ?? ''}
                              {b.load && b.load !== '—' ? ` @ ${b.load}` : ''}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        onClick={() => sendToGym(s)}
                        className="mt-4 h-[50px] rounded-md border border-ink type-button-link text-ink hover:bg-ink hover:text-on-primary transition-colors inline-flex items-center justify-center gap-2"
                      >
                        <Dumbbell size={16} strokeWidth={1.5} />
                        Send to gym tracker
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <BottomActionBar
        title="Training block"
        subline={program ? program.title : 'Generate a program to get started'}
        ghostLabel="View results"
        onGhost={() => navigate('/results')}
        primaryLabel="Open gym tracker"
        onPrimary={() => navigate('/gym')}
      />
    </div>
  );
}
