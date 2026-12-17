import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../lib/storage';
import { MetricKeys } from '../lib/types';
import {
  ARM_SWING_INFO,
  ARM_SWING_LABELS,
  MOBILITY_LABELS,
  TECHNIQUE_DIMENSIONS,
  mobilityFrom,
  recommendStyle,
  scoreTechnique,
  spikeNumbers,
} from '../lib/spikeScoring';
import type { ArmSwingStyle, CheckAnswer, MobilityLevel, SpikePosition } from '../lib/spikeScoring';
import { SectionHeader } from '../components/SectionHeader';
import SpikeVideoChecks from '../components/SpikeVideoChecks';
import RhythmTrainer from '../components/RhythmTrainer';

const POSITIONS: { value: SpikePosition; label: string }[] = [
  { value: 'outside', label: 'Outside hitter' },
  { value: 'opposite', label: 'Opposite' },
  { value: 'middle', label: 'Middle blocker' },
  { value: 'setter', label: 'Setter' },
  { value: 'other', label: 'Other' },
];

const POSITION_FROM_PROFILE: Record<string, SpikePosition> = {
  'Outside hitter': 'outside',
  Opposite: 'opposite',
  'Middle blocker': 'middle',
  Setter: 'setter',
};

const STYLES: ArmSwingStyle[] = ['bow-and-arrow', 'straight-high', 'hybrid', 'not-sure'];

const CHECK_OPTIONS: { value: CheckAnswer; label: string }[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'partly', label: 'Partly' },
  { value: 'no', label: 'Not yet' },
];

const MOBILITY_LEVELS: MobilityLevel[] = ['easy', 'tight', 'limited'];

const inputClass =
  'mt-1 w-full h-[48px] px-3 rounded-md border border-hairline type-body focus:outline-none focus:ring-2 focus:ring-primary';

const num = (s: string): number | undefined => {
  if (s.trim() === '') return undefined;
  const v = Number(s);
  return Number.isFinite(v) ? v : undefined;
};

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-md border border-hairline p-6 ${className}`}>{children}</div>;
}

function LadderRow({ label, value, max, tone }: { label: string; value?: number; max: number; tone: 'base' | 'one' | 'two' | 'top' }) {
  const width = value !== undefined ? Math.max(2, Math.round((Math.min(value, max) / max) * 100)) : 0;
  const bar = tone === 'top' ? 'bg-primary' : tone === 'two' ? 'bg-[#7d8f4c]' : tone === 'one' ? 'bg-[#465233]' : 'bg-key-border';
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 sm:grid-cols-[minmax(0,190px)_minmax(0,1fr)_64px]">
      <span className="type-body-sm text-ink-soft">{label}</span>
      <div className="hidden sm:block h-[18px] rounded-full bg-toggle overflow-hidden">
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${width}%` }} />
      </div>
      <span className="type-body-sm text-right text-ink tabular-nums sm:col-start-3">
        {value !== undefined ? `${Math.round(value)} cm` : '—'}
      </span>
    </div>
  );
}

export default function SpikeLab() {
  const athlete = useStore((s) => s.athlete);
  const sessions = useStore((s) => s.sessions);

  const latest = (id: string) => [...sessions].filter((s) => s.testId === id).sort((a, b) => b.date.localeCompare(a.date))[0];
  const approachSession = latest('approach');
  const cmjSession = latest('cmj');
  const abalakovSession = latest('abalakov');
  const testHeight = (s: (typeof sessions)[number] | undefined) => s?.metrics[MetricKeys.jumpHeightCm];

  const [position, setPosition] = useState<SpikePosition>(
    (athlete?.position && POSITION_FROM_PROFILE[athlete.position]) || 'outside',
  );
  const [heightCm, setHeightCm] = useState(athlete?.heightCm?.toString() ?? '');
  const [reachCm, setReachCm] = useState(athlete?.standingReachCm?.toString() ?? '');
  const [jumpHeight, setJumpHeight] = useState(testHeight(approachSession)?.toString() ?? '');
  const [cmj, setCmj] = useState(testHeight(cmjSession)?.toString() ?? '');
  const [abalakov, setAbalakov] = useState(testHeight(abalakovSession)?.toString() ?? '');
  const [style, setStyle] = useState<ArmSwingStyle>('not-sure');
  const [overheadLevel, setOverheadLevel] = useState<MobilityLevel | undefined>(undefined);
  const [behindLevel, setBehindLevel] = useState<MobilityLevel | undefined>(undefined);
  const [answers, setAnswers] = useState<Record<string, CheckAnswer | undefined>>({});

  const reach = num(reachCm);
  const nums = spikeNumbers({
    standingReachCm: reach,
    jumpHeightCm: num(jumpHeight),
    cmjCm: num(cmj),
    abalakovCm: num(abalakov),
  });
  const rec = recommendStyle({
    position,
    jumpHeightCm: num(jumpHeight),
    overheadMobility: mobilityFrom(overheadLevel),
    behindBackMobility: mobilityFrom(behindLevel),
    armSwingStyle: style,
  });
  const tech = scoreTechnique(answers);
  const started = tech.answered > 0;

  const ladder = [
    { label: 'Standing reach', value: reach, tone: 'base' as const },
    { label: 'Standing jump (no arm swing)', value: reach !== undefined && num(cmj) !== undefined ? reach + num(cmj)! : undefined, tone: 'one' as const },
    { label: 'Standing jump with arm swing', value: reach !== undefined && num(abalakov) !== undefined ? reach + num(abalakov)! : undefined, tone: 'two' as const },
    { label: 'Spike contact (approach)', value: nums.contactHeightCm, tone: 'top' as const },
  ];
  const ladderMax = Math.max(1, ...ladder.map((l) => l.value ?? 0));

  const jumpFields = [
    {
      key: 'approach',
      label: 'Approach jump',
      unit: 'cm',
      value: jumpHeight,
      set: setJumpHeight,
      placeholder: 'e.g. 52',
      session: approachSession,
      testId: 'approach',
      help: 'How high your feet leave the floor on a full spike approach. This one drives your contact height.',
    },
    {
      key: 'cmj',
      label: 'Standing jump, hands on hips',
      unit: 'cm',
      value: cmj,
      set: setCmj,
      placeholder: 'e.g. 40',
      session: cmjSession,
      testId: 'cmj',
      help: 'No run-up, no arm swing — your baseline jump.',
    },
    {
      key: 'abalakov',
      label: 'Standing jump with arm swing',
      unit: 'cm',
      value: abalakov,
      set: setAbalakov,
      placeholder: 'e.g. 46',
      session: abalakovSession,
      testId: 'abalakov',
      help: 'Same jump but swinging your arms — shows what your arms add.',
    },
  ];

  const metrics = [
    {
      label: 'Spike contact height',
      value: nums.contactHeightCm !== undefined ? `${Math.round(nums.contactHeightCm)} cm` : '—',
      sub:
        nums.contactHeightCm !== undefined
          ? `Standing reach ${Math.round(reach!)} cm + approach jump ${Math.round(num(jumpHeight)!)} cm`
          : 'Add your standing reach and an approach jump to see how high you touch.',
    },
    {
      label: 'Approach adds',
      value: nums.approachAdvantageCm !== undefined ? `${nums.approachAdvantageCm >= 0 ? '+' : ''}${nums.approachAdvantageCm.toFixed(1)} cm` : '—',
      sub:
        nums.approachAdvantageCm !== undefined
          ? 'Approach jump vs your standing jump (hands on hips).'
          : 'Needs an approach jump and a standing jump.',
    },
    {
      label: 'Arms add',
      value: nums.armSwingContributionCm !== undefined ? `${nums.armSwingContributionCm >= 0 ? '+' : ''}${nums.armSwingContributionCm.toFixed(1)} cm` : '—',
      sub:
        nums.armSwingContributionCm !== undefined
          ? 'Standing jump with arm swing vs hands on hips.'
          : 'Needs a standing jump with and without arm swing.',
    },
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 pb-[112px] pt-section">
      <SectionHeader
        eyebrow="Spike lab"
        title="Turn your jump into a spike touch."
        intro="Your jump tests give the height. A twelve-point technique checklist and your shoulder range give the plan. No numbers to estimate."
      />

      {/* headline numbers + reach ladder */}
      <section className="mt-10 rounded-md border border-hairline bg-track p-6 sm:p-8" aria-labelledby="spike-numbers">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <div>
            <p className="type-mono text-ink-eyebrow mb-4">Your spike numbers</p>
            <div className="space-y-5">
              {metrics.map((m, i) => (
                <div key={m.label}>
                  <p className="type-body-sm text-ink-muted">{m.label}</p>
                  <p className={`${i === 0 ? 'type-heading-lg' : 'type-heading-md'} mt-0.5 ${i === 0 && m.value !== '—' ? 'text-primary' : 'text-ink'}`}>
                    {m.value}
                  </p>
                  <p className="type-body-sm text-ink-muted mt-1">{m.sub}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:border-l lg:border-hairline lg:pl-8">
            <p className="type-mono text-ink-eyebrow mb-4">How high you reach</p>
            <div className="space-y-4">
              {ladder.map((l) => (
                <LadderRow key={l.label} label={l.label} value={l.value} max={ladderMax} tone={l.tone} />
              ))}
            </div>
            <p className="type-body-sm text-ink-muted mt-5">
              Each bar adds the jump to your standing reach. The lime bar is the height you can hit the ball at today.
            </p>
          </div>
        </div>
      </section>

      <SpikeVideoChecks
        heightCm={num(heightCm)}
        handedness={athlete?.handedness}
        onHints={(hints) => setAnswers((a) => ({ ...a, ...hints }))}
        onApproachHeight={(cm) => setJumpHeight(String(cm))}
      />

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* left: who you are + what we auto-fill */}
        <div className="space-y-6">
          <Card>
            <p className="type-mono text-ink-eyebrow mb-4">You</p>
            <p className="type-body-sm text-ink-soft mb-2">Position</p>
            <div className="flex flex-wrap gap-2">
              {POSITIONS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setPosition(p.value)}
                  aria-pressed={position === p.value}
                  className={`h-[38px] px-4 rounded-full border type-tab transition ${
                    position === p.value
                      ? 'bg-primary text-on-primary border-primary'
                      : 'text-ink-inactive border-hairline hover:border-ink hover:text-ink'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4">
              <label className="block">
                <span className="type-body-sm text-ink-soft">Height <span className="text-ink-subtle">cm</span></span>
                <input className={inputClass} inputMode="decimal" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} placeholder="190" />
              </label>
              <label className="block">
                <span className="type-body-sm text-ink-soft">Standing reach <span className="text-ink-subtle">cm</span></span>
                <input className={inputClass} inputMode="decimal" value={reachCm} onChange={(e) => setReachCm(e.target.value)} placeholder="246" />
              </label>
            </div>
            <p className="type-body-sm text-ink-subtle mt-2">
              Standing reach: stand tall against a wall, reach one arm straight up and mark your fingertip.
            </p>
          </Card>

          <Card>
            <p className="type-mono text-ink-eyebrow mb-1">Your jump numbers</p>
            <p className="type-body-sm text-ink-muted mb-4">
              Filled from your newest Jump Lab tests when they exist — or type a number from any other test.
            </p>
            <div className="space-y-5">
              {jumpFields.map((f) => {
                const latestHeight = testHeight(f.session);
                return (
                  <label key={f.key} className="block">
                    <span className="type-body-sm text-ink-soft flex items-baseline gap-2">
                      {f.label}
                      <span className="text-ink-subtle">{f.unit}</span>
                    </span>
                    <input
                      className={inputClass}
                      inputMode="decimal"
                      value={f.value}
                      onChange={(e) => f.set(e.target.value)}
                      placeholder={f.placeholder}
                    />
                    <span className="type-body-sm text-ink-subtle block mt-1">{f.help}</span>
                    <span className="type-body-sm text-ink-subtle block mt-1">
                      {f.session ? (
                        <>
                          From your {f.session.date} test ({latestHeight?.toFixed(1)} cm){' '}
                          {latestHeight !== undefined && f.value !== latestHeight.toString() ? (
                            <button type="button" onClick={() => f.set(latestHeight.toString())} className="text-primary underline">
                              use latest
                            </button>
                          ) : null}
                          {' · '}
                          <Link to={`/lab/${f.testId}`} className="text-primary underline">
                            measure again
                          </Link>
                        </>
                      ) : (
                        <>
                          {f.value ? 'Entered by hand — ' : 'Not measured yet — '}
                          <Link to={`/lab/${f.testId}`} className="text-primary underline">
                            {f.value ? 'retest in the Lab' : 'measure it in the Lab'}
                          </Link>
                        </>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
          </Card>

          <RhythmTrainer />

          <Card>
            <p className="type-mono text-ink-eyebrow mb-4">Shoulder check</p>
            <div className="space-y-4">
              <div>
                <p className="type-body-sm text-ink-soft mb-2">Arms straight overhead, close to your ears — without arching your back.</p>
                <div className="flex flex-wrap gap-2">
                  {MOBILITY_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setOverheadLevel(overheadLevel === lvl ? undefined : lvl)}
                      aria-pressed={overheadLevel === lvl}
                      className={`h-[36px] px-4 rounded-full border type-tab transition ${
                        overheadLevel === lvl ? 'bg-primary text-on-primary border-primary' : 'text-ink-inactive border-hairline hover:border-ink hover:text-ink'
                      }`}
                    >
                      {MOBILITY_LABELS[lvl]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="type-body-sm text-ink-soft mb-2">Touch your hands behind your back — one over each shoulder.</p>
                <div className="flex flex-wrap gap-2">
                  {MOBILITY_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setBehindLevel(behindLevel === lvl ? undefined : lvl)}
                      aria-pressed={behindLevel === lvl}
                      className={`h-[36px] px-4 rounded-full border type-tab transition ${
                        behindLevel === lvl ? 'bg-primary text-on-primary border-primary' : 'text-ink-inactive border-hairline hover:border-ink hover:text-ink'
                      }`}
                    >
                      {MOBILITY_LABELS[lvl]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <p className="type-mono text-ink-eyebrow mb-2">Your arm swing today</p>
            <div className="flex flex-wrap gap-2">
              {STYLES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStyle(s)}
                  aria-pressed={style === s}
                  className={`h-[38px] px-4 rounded-full border type-tab transition ${
                    style === s ? 'bg-primary text-on-primary border-primary' : 'text-ink-inactive border-hairline hover:border-ink hover:text-ink'
                  }`}
                >
                  {ARM_SWING_LABELS[s]}
                </button>
              ))}
            </div>
            <p className="type-body-sm text-ink-muted mt-3">
              <span className="text-ink">{ARM_SWING_INFO[style].summary}.</span> {ARM_SWING_INFO[style].how}
            </p>
          </Card>
        </div>

        {/* right: recommendation, checklist, fixes */}
        <div className="space-y-6">
          <Card className="border-primary/50 bg-primary/[0.06]">
            <p className="type-mono text-ink-eyebrow mb-2">Recommended arm swing</p>
            <h3 className="type-heading-md text-ink">{ARM_SWING_LABELS[rec.style]}</h3>
            <p className="type-body-sm text-primary mt-1">{ARM_SWING_INFO[rec.style].summary}</p>
            <p className="type-body text-ink-soft mt-3">{rec.reason}</p>
            {style !== 'not-sure' && style !== rec.style ? (
              <p className="type-body-sm text-ink-muted mt-3">
                You swing {ARM_SWING_LABELS[style].toLowerCase()} today; try {ARM_SWING_LABELS[rec.style].toLowerCase()} and compare your contact height.
              </p>
            ) : style === rec.style ? (
              <p className="type-body-sm text-ink-muted mt-3">That matches the swing you use — you are set.</p>
            ) : null}
          </Card>

          <Card>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="type-mono text-ink-eyebrow mb-1">Technique check</p>
                <p className="type-body-sm text-ink-muted">Tick what is true in your spike. No numbers to estimate.</p>
              </div>
              <p className="type-heading-md text-ink tabular-nums">
                {started ? tech.score : '—'}
                <span className="type-body text-ink-muted">/100</span>
              </p>
            </div>
            <div className="mt-4 h-[8px] rounded-full bg-toggle overflow-hidden" aria-hidden="true">
              <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${started ? tech.score : 0}%` }} />
            </div>
            <p className="type-body-sm text-ink-subtle mt-2">
              {tech.answered} of {tech.total} checks answered{started ? '' : ' — your score fills in as you tick'}.
            </p>

            <div className="mt-6 space-y-6">
              {TECHNIQUE_DIMENSIONS.map((dim) => {
                const ds = tech.dimensions.find((d) => d.key === dim.key)!;
                return (
                  <div key={dim.key} className="border-t border-hairline pt-5 first:border-t-0 first:pt-0">
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="type-title text-ink">{dim.label}</h3>
                      <span className="type-body-sm text-ink-muted tabular-nums">
                        {ds.score}/{dim.max}
                      </span>
                    </div>
                    <div className="mt-3 space-y-3">
                      {dim.checks.map((c) => (
                        <div key={c.id} className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
                          <p className="type-body-sm text-ink-soft">{c.text}</p>
                          <div className="flex gap-1 rounded-full bg-toggle p-1 w-fit shrink-0" role="group" aria-label={c.text}>
                            {CHECK_OPTIONS.map((opt) => {
                              const active = answers[c.id] === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() =>
                                    setAnswers((a) => ({ ...a, [c.id]: active ? undefined : opt.value }))
                                  }
                                  className={`h-[32px] px-3 rounded-full type-tab transition ${
                                    active
                                      ? opt.value === 'yes'
                                        ? 'bg-primary text-on-primary'
                                        : opt.value === 'partly'
                                          ? 'bg-key-border text-ink'
                                          : 'bg-hairline text-ink-soft'
                                      : 'text-ink-inactive hover:text-ink'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <p className="type-mono text-ink-eyebrow mb-1">Fix next</p>
            {!started ? (
              <p className="type-body-sm text-ink-muted">
                Answer the checklist above and your biggest fixes — each with a drill and a cue — appear here.
              </p>
            ) : tech.gaps.length === 0 ? (
              <p className="type-body text-ink">
                All twelve checks are ticked — technique is clean. Keep it sharp and retest after your next block.
              </p>
            ) : (
              <>
                <p className="type-body-sm text-ink-muted mb-4">
                  Start with the top item. Each drill and cue targets exactly what is not ticked yes yet.
                </p>
                <div className="space-y-3">
                  {tech.gaps.slice(0, 3).map((g) => (
                    <div key={g.key} className="rounded-md border border-hairline p-4">
                      <div className="flex items-baseline justify-between gap-4">
                        <p className="type-title text-ink">{g.short}</p>
                        <span className="type-mono text-ink-eyebrow">−{g.lost} pts</span>
                      </div>
                      {g.missing.length ? (
                        <ul className="mt-1 space-y-0.5">
                          {g.missing.map((m) => (
                            <li key={m} className="type-body-sm text-ink-muted">
                              {m}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      <p className="type-body-sm text-ink mt-3">
                        <span className="text-primary">Drill:</span> {g.drill}
                      </p>
                      <p className="type-body-sm text-ink-soft">
                        <span className="text-primary">Cue:</span> {g.cue}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
