import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../lib/storage';
import type { AthleteProfile, Experience, Sport } from '../lib/types';
import { SectionHeader } from '../components/SectionHeader';

const SPORTS: { value: Sport; label: string }[] = [
  { value: 'volleyball', label: 'Volleyball' },
  { value: 'basketball', label: 'Basketball' },
  { value: 'other', label: 'Other' },
];

const POSITIONS: Record<Sport, string[]> = {
  volleyball: ['Outside hitter', 'Opposite', 'Middle blocker', 'Setter', 'Libero'],
  basketball: ['PG', 'SG', 'SF', 'PF', 'C'],
  other: [],
};

const EXPERIENCE: { value: Experience; label: string }[] = [
  { value: 'novice', label: 'Novice' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

function Field({
  label,
  unit,
  children,
  hint,
}: {
  label: string;
  unit?: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="type-body-sm text-ink-soft flex items-baseline gap-2">
        {label}
        {unit ? <span className="text-ink-subtle type-mono normal-case">{unit}</span> : null}
      </span>
      <div className="mt-2">{children}</div>
      {hint ? <span className="type-body-sm text-ink-subtle">{hint}</span> : null}
    </label>
  );
}

const inputClass =
  'w-full h-[52px] px-4 rounded-md border border-hairline bg-canvas type-body text-ink focus:outline-none focus:ring-2 focus:ring-ink';

export default function AthleteProfile() {
  const navigate = useNavigate();
  const athlete = useStore((s) => s.athlete);
  const setAthlete = useStore((s) => s.setAthlete);
  const loadDemo = useStore((s) => s.loadDemo);
  const hasData = useStore(
    (s) => s.athlete !== null || s.sessions.length > 0 || s.workouts.length > 0 || s.program !== null,
  );
  const [confirmDemo, setConfirmDemo] = useState(false);

  const [name, setName] = useState(athlete?.name ?? '');
  const [sport, setSport] = useState<Sport>(athlete?.sport ?? 'volleyball');
  const [position, setPosition] = useState(athlete?.position ?? '');
  const [heightCm, setHeightCm] = useState(athlete?.heightCm?.toString() ?? '');
  const [reachCm, setReachCm] = useState(athlete?.standingReachCm?.toString() ?? '');
  const [massKg, setMassKg] = useState(athlete?.bodyMassKg?.toString() ?? '');
  const [experience, setExperience] = useState<Experience>(athlete?.experience ?? 'intermediate');
  const [handedness, setHandedness] = useState<'left' | 'right'>(athlete?.handedness ?? 'right');

  const save = () => {
    // Only store real numbers; a comma decimal such as "190,5" is read as 190.5, other text is dropped.
    const num = (s: string): number | undefined => {
      const raw = s.trim().replace(',', '.');
      const n = Number(raw);
      return raw !== '' && Number.isFinite(n) ? n : undefined;
    };
    const profile: AthleteProfile = {
      id: athlete?.id ?? `ath-${Date.now().toString(36)}`,
      name: name.trim() || 'Athlete',
      sport,
      position: position.trim() || undefined,
      heightCm: num(heightCm),
      standingReachCm: num(reachCm),
      bodyMassKg: num(massKg),
      experience,
      handedness,
      createdAt: athlete?.createdAt ?? new Date().toISOString(),
    };
    setAthlete(profile);
    navigate('/lab');
  };

  return (
    <div className="max-w-[660px] mx-auto px-4 md:px-0 pb-[112px] pt-section">
      <SectionHeader
        eyebrow="Athlete"
        title="Tell us who's jumping."
        intro="Your profile powers the reference bands and the program generator."
      />

      <div className="mt-10 space-y-6">
        <Field label="Name">
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
          />
        </Field>

        <Field label="Sport">
          <div className="flex items-center gap-1 rounded-full bg-toggle p-1 w-fit">
            {SPORTS.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => {
                  setSport(s.value);
                  setPosition('');
                }}
                className={`h-[38px] px-4 rounded-full type-tab ${
                  sport === s.value ? 'bg-primary text-on-primary' : 'text-ink-inactive'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Position">
          {POSITIONS[sport].length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {POSITIONS[sport].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPosition(p)}
                  className={`h-[38px] px-4 rounded-full border type-tab ${
                    position === p
                      ? 'bg-primary text-on-primary border-primary'
                      : 'text-ink-inactive border-hairline'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          ) : (
            <input
              className={inputClass}
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              placeholder="Position (optional)"
            />
          )}
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Height" unit="cm">
            <input
              className={inputClass}
              inputMode="decimal"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              placeholder="190"
            />
          </Field>
          <Field label="Standing reach" unit="cm">
            <input
              className={inputClass}
              inputMode="decimal"
              value={reachCm}
              onChange={(e) => setReachCm(e.target.value)}
              placeholder="246"
            />
          </Field>
          <Field label="Body mass" unit="kg">
            <input
              className={inputClass}
              inputMode="decimal"
              value={massKg}
              onChange={(e) => setMassKg(e.target.value)}
              placeholder="84"
            />
          </Field>
        </div>

        <Field label="Experience">
          <div className="flex items-center gap-1 rounded-full bg-toggle p-1 w-fit">
            {EXPERIENCE.map((e) => (
              <button
                key={e.value}
                type="button"
                onClick={() => setExperience(e.value)}
                className={`h-[38px] px-4 rounded-full type-tab ${
                  experience === e.value ? 'bg-primary text-on-primary' : 'text-ink-inactive'
                }`}
              >
                {e.label}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Handedness">
          <div className="flex items-center gap-1 rounded-full bg-toggle p-1 w-fit">
            {(['left', 'right'] as const).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHandedness(h)}
                className={`h-[38px] px-4 rounded-full type-tab capitalize ${
                  handedness === h ? 'bg-primary text-on-primary' : 'text-ink-inactive'
                }`}
              >
                {h}
              </button>
            ))}
          </div>
        </Field>

        <div className="flex items-center gap-3 pt-4">
          <button
            type="button"
            onClick={save}
            className="h-[60px] px-6 rounded-md type-button text-on-primary bg-primary hover:opacity-90 transition-opacity"
          >
            Save and continue
          </button>
          <button
            type="button"
            onClick={() => {
              if (!hasData || confirmDemo) {
                loadDemo();
                navigate('/lab');
              } else {
                setConfirmDemo(true);
              }
            }}
            className={`h-[60px] px-6 rounded-md type-button-link ${confirmDemo ? 'text-primary' : 'text-ink-subtle hover:text-ink'}`}
          >
            {confirmDemo ? 'Click again to replace your data' : 'Load demo athlete'}
          </button>
        </div>
      </div>
    </div>
  );
}
