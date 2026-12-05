import { useMemo, useState } from 'react';
import { useStore } from '../lib/storage';
import { MetricKeys } from '../lib/types';
import {
  scoreSpike,
  recommendStyle,
  defaultTechniqueDimensions,
  TECHNIQUE_DIMENSIONS,
  ARM_SWING_LABELS,
} from '../lib/spikeScoring';
import type { ArmSwingStyle, SpikePosition } from '../lib/spikeScoring';
import { SectionHeader } from '../components/SectionHeader';

const POSITIONS: { value: SpikePosition; label: string }[] = [
  { value: 'outside', label: 'Outside hitter' },
  { value: 'opposite', label: 'Opposite' },
  { value: 'middle', label: 'Middle blocker' },
  { value: 'setter', label: 'Setter' },
  { value: 'other', label: 'Other' },
];

const STYLES: { value: ArmSwingStyle; label: string }[] = [
  { value: 'bow-and-arrow', label: 'Bow-and-arrow' },
  { value: 'straight-high', label: 'Straight-high' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'not-sure', label: 'Not sure' },
];

const inputClass =
  'w-full h-[50px] px-3 rounded-md border border-hairline type-body focus:outline-none focus:ring-2 focus:ring-ink';

export default function SpikeLab() {
  const athlete = useStore((s) => s.athlete);
  const sessions = useStore((s) => s.sessions);

  const cmjSession = [...sessions].filter((s) => s.testId === 'cmj').sort((a, b) => b.date.localeCompare(a.date))[0];
  const abalakovSession = [...sessions].filter((s) => s.testId === 'abalakov').sort((a, b) => b.date.localeCompare(a.date))[0];

  const [position, setPosition] = useState<SpikePosition>('outside');
  const [heightCm, setHeightCm] = useState(athlete?.heightCm?.toString() ?? '');
  const [reachCm, setReachCm] = useState(athlete?.standingReachCm?.toString() ?? '');
  const [steps, setSteps] = useState<3 | 4>(4);
  const [speed, setSpeed] = useState('');
  const [jumpHeight, setJumpHeight] = useState('');
  const [cmj, setCmj] = useState(cmjSession?.metrics[MetricKeys.jumpHeightCm]?.toString() ?? '');
  const [abalakov, setAbalakov] = useState(
    abalakovSession?.metrics[MetricKeys.jumpHeightCm]?.toString() ?? '',
  );
  const [style, setStyle] = useState<ArmSwingStyle>('not-sure');
  const [overhead, setOverhead] = useState(3);
  const [behind, setBehind] = useState(3);
  const [dimState, setDimState] = useState<Record<string, number>>({});

  const input = {
    handedness: athlete?.handedness,
    position,
    heightCm: heightCm ? Number(heightCm) : undefined,
    standingReachCm: reachCm ? Number(reachCm) : undefined,
    approachSteps: steps,
    approachSpeedMps: speed ? Number(speed) : undefined,
    jumpHeightCm: jumpHeight ? Number(jumpHeight) : undefined,
    cmjCm: cmj ? Number(cmj) : undefined,
    abalakovCm: abalakov ? Number(abalakov) : undefined,
    armSwingStyle: style,
    overheadMobility: overhead,
    behindBackMobility: behind,
  };

  const result = useMemo(() => scoreSpike(input), [
    // eslint-disable-next-line react-hooks/exhaustive-deps
    position, heightCm, reachCm, steps, speed, jumpHeight, cmj, abalakov, style, overhead, behind,
  ]);

  const defaults = defaultTechniqueDimensions(input);
  const defaultByKey = Object.fromEntries(defaults.map((d) => [d.key, d.score]));
  const dims = TECHNIQUE_DIMENSIONS.map((d) => ({ ...d, score: dimState[d.key] ?? defaultByKey[d.key] }));
  const techniqueScore = dims.reduce((s, d) => s + d.score, 0);

  const rec = recommendStyle(input);

  return (
    <div className="max-w-[1069px] mx-auto px-4 md:px-0 pb-[112px] pt-section">
      <SectionHeader
        eyebrow="Spike lab"
        title="Find your arm swing."
        intro="Contact height, approach advantage, a recommended swing style, and a technique score across six dimensions."
      />

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* inputs */}
        <div className="space-y-5">
          <div>
            <p className="type-body-sm text-ink-soft mb-2">Position</p>
            <div className="flex flex-wrap gap-2">
              {POSITIONS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setPosition(p.value)}
                  className={`h-[38px] px-4 rounded-full border type-tab ${
                    position === p.value ? 'bg-primary text-on-primary border-primary' : 'text-ink-inactive border-hairline'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="type-body-sm text-ink-soft">Height (cm)</span>
              <input className={inputClass} inputMode="decimal" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} placeholder="190" />
            </label>
            <label className="block">
              <span className="type-body-sm text-ink-soft">Standing reach (cm)</span>
              <input className={inputClass} inputMode="decimal" value={reachCm} onChange={(e) => setReachCm(e.target.value)} placeholder="246" />
            </label>
          </div>

          <div>
            <p className="type-body-sm text-ink-soft mb-2">Approach steps</p>
            <div className="flex items-center gap-1 rounded-full bg-toggle p-1 w-fit">
              {([3, 4] as const).map((n) => (
                <button key={n} type="button" onClick={() => setSteps(n)} className={`h-[38px] px-4 rounded-full type-tab ${steps === n ? 'bg-primary text-on-primary' : 'text-ink-inactive'}`}>
                  {n} steps
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="type-body-sm text-ink-soft">Approach speed (m/s)</span>
              <input className={inputClass} inputMode="decimal" step="0.1" value={speed} onChange={(e) => setSpeed(e.target.value)} placeholder="3.4" />
            </label>
            <label className="block">
              <span className="type-body-sm text-ink-soft">Approach jump height (cm)</span>
              <input className={inputClass} inputMode="decimal" step="0.1" value={jumpHeight} onChange={(e) => setJumpHeight(e.target.value)} placeholder="58" />
            </label>
            <label className="block">
              <span className="type-body-sm text-ink-soft">CMJ height (cm)</span>
              <input className={inputClass} inputMode="decimal" step="0.1" value={cmj} onChange={(e) => setCmj(e.target.value)} placeholder="40" />
            </label>
            <label className="block">
              <span className="type-body-sm text-ink-soft">Abalakov height (cm)</span>
              <input className={inputClass} inputMode="decimal" step="0.1" value={abalakov} onChange={(e) => setAbalakov(e.target.value)} placeholder="46" />
            </label>
          </div>

          <div>
            <p className="type-body-sm text-ink-soft mb-2">Arm-swing style</p>
            <div className="flex flex-wrap gap-2">
              {STYLES.map((s) => (
                <button key={s.value} type="button" onClick={() => setStyle(s.value)} className={`h-[38px] px-4 rounded-full border type-tab ${style === s.value ? 'bg-primary text-on-primary border-primary' : 'text-ink-inactive border-hairline'}`}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="type-body-sm text-ink-soft mb-1">Overhead mobility: {overhead}/5</p>
              <input type="range" min={1} max={5} step={1} value={overhead} onChange={(e) => setOverhead(Number(e.target.value))} className="w-full accent-black" />
            </div>
            <div>
              <p className="type-body-sm text-ink-soft mb-1">Behind-back reach: {behind}/5</p>
              <input type="range" min={1} max={5} step={1} value={behind} onChange={(e) => setBehind(Number(e.target.value))} className="w-full accent-black" />
            </div>
          </div>
        </div>

        {/* outputs */}
        <div className="space-y-6">
          <div className="rounded-md border border-hairline p-6">
            <p className="type-mono text-ink-eyebrow mb-2">Recommended arm swing</p>
            <h3 className="type-heading-md text-ink">{ARM_SWING_LABELS[rec.style]}</h3>
            <p className="type-body-sm text-ink-muted mt-2">{rec.reason}</p>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-md border border-hairline p-4">
              <p className="type-mono text-ink-eyebrow">Contact height</p>
              <p className="type-title text-ink mt-2">
                {result.contactHeightCm !== undefined ? `${result.contactHeightCm.toFixed(1)} cm` : '—'}
              </p>
            </div>
            <div className="rounded-md border border-hairline p-4">
              <p className="type-mono text-ink-eyebrow">Approach advantage</p>
              <p className="type-title text-ink mt-2">
                {result.approachAdvantageCm !== undefined ? `${result.approachAdvantageCm >= 0 ? '+' : ''}${result.approachAdvantageCm.toFixed(1)} cm` : '—'}
              </p>
            </div>
            <div className="rounded-md border border-hairline p-4">
              <p className="type-mono text-ink-eyebrow">Arm-swing contribution</p>
              <p className="type-title text-ink mt-2">
                {result.armSwingContributionCm !== undefined ? `${result.armSwingContributionCm >= 0 ? '+' : ''}${result.armSwingContributionCm.toFixed(1)} cm` : '—'}
              </p>
            </div>
          </div>

          <div className="rounded-md border border-hairline p-6">
            <div className="flex items-baseline justify-between">
              <p className="type-mono text-ink-eyebrow">Technique score</p>
              <p className="type-heading-md text-ink">
                {techniqueScore}
                <span className="type-body text-ink-muted">/100</span>
              </p>
            </div>
            <div className="mt-5 space-y-4">
              {dims.map((d) => (
                <div key={d.key}>
                  <div className="flex items-baseline justify-between">
                    <span className="type-body-sm text-ink-soft">{d.label}</span>
                    <span className="type-body-sm text-ink-subtle">{d.score}/{d.max}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={d.max}
                    step={1}
                    value={d.score}
                    onChange={(e) => setDimState((s) => ({ ...s, [d.key]: Number(e.target.value) }))}
                    className="w-full accent-black"
                    aria-label={d.label}
                  />
                </div>
              ))}
            </div>
          </div>

          {result.drills.length > 0 ? (
            <div className="rounded-md border border-hairline p-6">
              <p className="type-mono text-ink-eyebrow mb-2">Drills for your two weakest areas</p>
              <ul className="space-y-1">
                {result.drills.map((d, i) => (
                  <li key={`${d}-${i}`} className="type-body-sm text-ink-muted">
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="rounded-md border border-hairline p-6">
            <p className="type-mono text-ink-eyebrow mb-2">Cue library</p>
            <ul className="space-y-1">
              {result.cues.map((c) => (
                <li key={c} className="type-body-sm text-ink-muted">“{c}”</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
