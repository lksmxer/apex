// The eight jump test definitions: protocol, inputs, cues, faults.
// Inputs are written for athletes, not labs: ask for jump height (cm) and plain seconds first;
// specialist measurements (flight time, RSI, drop-off %) sit behind `advanced: true`.

import type { JumpTestId } from '../lib/types';

export interface InputField {
  key: string;
  label: string;
  type: 'number' | 'select' | 'text';
  unit?: string;
  placeholder?: string;
  step?: number;
  min?: number;
  options?: { value: string; label: string }[];
  help?: string;
  /** Specialist measurement: shown under "Other ways to measure" instead of the main fields. */
  advanced?: boolean;
  /** Friendlier display unit; the typed value is multiplied by factor before it's stored. */
  ui?: { unit: string; factor: number; step?: number; placeholder?: string };
}

export interface JumpTest {
  id: JumpTestId;
  name: string;
  shortName: string;
  description: string;
  protocolSteps: string[];
  requiredInputs: InputField[];
  optionalInputs: InputField[];
  primaryMetric: string;
  primaryUnit: string;
  normKey: string;
  supportsVideo: boolean;
  coachingCues: string[];
  commonFaults: string[];
}

const n = (
  key: string,
  label: string,
  opts: Partial<InputField> = {},
): InputField => ({ key, label, type: 'number', ...opts });

// Milliseconds are stored, seconds are typed.
const seconds = { unit: 's', factor: 1000, step: 0.01 };

const jumpHeight = (label = 'Jump height', extra: Partial<InputField> = {}): InputField =>
  n('jumpHeightCm', label, {
    unit: 'cm',
    step: 0.1,
    min: 0,
    placeholder: 'e.g. 40',
    help: 'How high you got — from a wall test, an app, or a slow-motion video.',
    ...extra,
  });

const airTime = (): InputField =>
  n('flightTimeMs', 'Air time', {
    unit: 'ms',
    ui: { ...seconds, placeholder: 'e.g. 0.56' },
    step: 1,
    min: 0,
    placeholder: 'e.g. 560',
    advanced: true,
    help: 'Only if you measured it with a timing gate or jump app. Otherwise just enter jump height.',
  });

export const JUMP_TESTS: JumpTest[] = [
  {
    id: 'cmj',
    name: 'Countermovement Jump',
    shortName: 'CMJ',
    description: 'Hands on hips, quick dip, jump for max height.',
    protocolSteps: [
      'Hands on hips, stand tall with feet shoulder-width.',
      'Perform a quick countermovement (dip) to about a quarter squat.',
      'Jump as high as possible without pausing.',
      'Land in the same extended position you took off from.',
    ],
    requiredInputs: [jumpHeight()],
    optionalInputs: [
      n('timeToTakeoffMs', 'Dip to takeoff', {
        unit: 'ms',
        ui: { ...seconds, placeholder: 'e.g. 0.70' },
        step: 1,
        min: 0,
        placeholder: 'e.g. 700',
        advanced: true,
        help: 'From the start of your dip to leaving the floor. Optional — coaches use it for an extra score (RSI-mod).',
      }),
      airTime(),
    ],
    primaryMetric: 'Jump height',
    primaryUnit: 'cm',
    normKey: 'standingVertical',
    supportsVideo: true,
    coachingCues: ['Dip fast, don\u2019t pause', 'Drive through the whole foot', 'Extend ankles, knees and hips'],
    commonFaults: ['Dipping too deep', 'Pausing at the bottom', 'Landing with flexed knees'],
  },
  {
    id: 'abalakov',
    name: 'Abalakov Jump',
    shortName: 'Abalakov',
    description: 'CMJ with a full arm swing.',
    protocolSteps: [
      'Stand tall, arms at your sides.',
      'Dip and swing both arms back and up as you jump.',
      'Reach overhead at the highest point.',
      'Land balanced on two feet.',
    ],
    requiredInputs: [jumpHeight()],
    optionalInputs: [airTime()],
    primaryMetric: 'Jump height',
    primaryUnit: 'cm',
    normKey: 'standingVertical',
    supportsVideo: true,
    coachingCues: ['Swing arms hard', 'Arms reach high at the peak', 'Time the swing with the dip'],
    commonFaults: ['Late arm swing', 'Arms staying low', 'Over-arching the back'],
  },
  {
    id: 'sj',
    name: 'Squat Jump',
    shortName: 'SJ',
    description: 'Pause in a semi-squat, then jump with no dip.',
    protocolSteps: [
      'Lower into a self-selected semi-squat and hold still for ~2 seconds.',
      'Without any countermovement, jump as high as possible.',
      'Land softly and stand up.',
    ],
    requiredInputs: [jumpHeight()],
    optionalInputs: [airTime()],
    primaryMetric: 'Jump height',
    primaryUnit: 'cm',
    normKey: 'standingVertical',
    supportsVideo: true,
    coachingCues: ['Hold the pause, no dip', 'Drive up from stillness', 'Push the floor away'],
    commonFaults: ['Sneaking in a dip', 'Rising onto toes early', 'Shallow squat position'],
  },
  {
    id: 'dj',
    name: 'Drop Jump',
    shortName: 'DJ',
    description: 'Step off a box, land and rebound as fast as possible.',
    protocolSteps: [
      'Stand on a 30–40 cm box.',
      'Step (don\u2019t jump) off the box.',
      'Land on both feet and rebound up as quickly as possible.',
      'Keep your time on the floor as short as you can.',
    ],
    requiredInputs: [
      jumpHeight('Rebound height', {
        help: 'How high you got on the rebound jump.',
      }),
      n('contactTimeMs', 'Time on the floor', {
        unit: 'ms',
        ui: { ...seconds, placeholder: 'e.g. 0.22' },
        step: 1,
        min: 0,
        placeholder: 'e.g. 220',
        help: 'How long your feet touched the floor before pushing off again — count frames on a slow-motion video, or read it from a jump mat.',
      }),
    ],
    optionalInputs: [
      airTime(),
      n('boxHeightCm', 'Box height', { unit: 'cm', step: 5, min: 0, placeholder: 'e.g. 35', advanced: true }),
    ],
    primaryMetric: 'Rebound score',
    primaryUnit: 'm/s',
    normKey: 'rsi',
    supportsVideo: true,
    coachingCues: ['Step off, don\u2019t jump down', 'Rebound off the floor instantly', 'Stay stiff through the ankle'],
    commonFaults: ['Sinking into a deep landing', 'Long ground contact', 'Jumping down off the box'],
  },
  {
    id: 'single-leg',
    name: 'Single-Leg Jump',
    shortName: 'Single-leg',
    description: 'CMJ/SJ on one leg, each side.',
    protocolSteps: [
      'Stand on one leg, hands on hips.',
      'Dip and jump as high as possible on that leg.',
      'Land on the same leg and hold.',
      'Repeat for the other leg. Rest fully between sides.',
    ],
    requiredInputs: [
      n('leftCm', 'Left leg jump height', {
        unit: 'cm',
        step: 0.1,
        min: 0,
        placeholder: 'e.g. 32',
        help: 'How high you got jumping off your left leg.',
      }),
      n('rightCm', 'Right leg jump height', {
        unit: 'cm',
        step: 0.1,
        min: 0,
        placeholder: 'e.g. 34',
        help: 'How high you got jumping off your right leg.',
      }),
    ],
    optionalInputs: [
      n('leftFlightMs', 'Left leg air time', {
        unit: 'ms',
        ui: { ...seconds, placeholder: 'e.g. 0.40' },
        step: 1,
        min: 0,
        advanced: true,
      }),
      n('rightFlightMs', 'Right leg air time', {
        unit: 'ms',
        ui: { ...seconds, placeholder: 'e.g. 0.42' },
        step: 1,
        min: 0,
        advanced: true,
      }),
      n('bilateralCm', 'Two-leg jump height', {
        unit: 'cm',
        step: 0.1,
        min: 0,
        placeholder: 'e.g. 40',
        advanced: true,
        help: 'Optional: your usual two-leg CMJ, to compare the pair against both legs together.',
      }),
    ],
    primaryMetric: 'Side difference',
    primaryUnit: '%',
    normKey: 'asymmetry',
    supportsVideo: true,
    coachingCues: ['Stay balanced on one foot', 'Land soft and hold', 'Compare sides, don\u2019t favor one'],
    commonFaults: ['Touching down with the free leg', 'Rotating off the stance leg', 'Shallow dip'],
  },
  {
    id: 'approach',
    name: 'Approach Jump',
    shortName: 'Approach',
    description: '3–4 step run-up into a jump takeoff.',
    protocolSteps: [
      'Take 3–4 accelerating steps into the plant.',
      'Convert horizontal speed into a vertical takeoff.',
      'Jump for max height and reach.',
      'Land balanced.',
    ],
    requiredInputs: [jumpHeight('Approach jump height')],
    optionalInputs: [
      n('approachSpeedMps', 'Run-up speed', {
        unit: 'm/s',
        step: 0.1,
        min: 0,
        placeholder: 'e.g. 3.4',
        advanced: true,
        help: 'Optional: how fast you ran into the takeoff (for example a 5 m sprint time converted to m/s).',
      }),
      airTime(),
    ],
    primaryMetric: 'Jump height',
    primaryUnit: 'cm',
    normKey: 'approach',
    supportsVideo: true,
    coachingCues: ['Accelerate into the plant', 'Penultimate step long and low', 'Arms drive up at takeoff'],
    commonFaults: ['Upright penultimate step', 'Decelerating into the plant', 'Flat-footed takeoff'],
  },
  {
    id: 'loaded',
    name: 'Loaded Jump',
    shortName: 'Loaded',
    description: 'Jump with added weight to see how much height you keep.',
    protocolSteps: [
      'Warm up with unloaded jumps.',
      'Jump with added weight — a light load (about 20% of body mass) and a heavier one (about 40%).',
      'Record how high you jump at each weight.',
      'Rest fully between loads.',
    ],
    requiredInputs: [
      n('h0', 'Bodyweight jump height', {
        unit: 'cm',
        step: 0.1,
        min: 0,
        placeholder: 'e.g. 40',
        help: 'Your normal jump height with no added weight.',
      }),
      n('load1Kg', 'Added weight', { unit: 'kg', step: 0.5, min: 0, placeholder: 'e.g. 17' }),
      n('h1', 'Jump height with weight', {
        unit: 'cm',
        step: 0.1,
        min: 0,
        placeholder: 'e.g. 36',
      }),
    ],
    optionalInputs: [
      n('load2Kg', 'Second added weight', { unit: 'kg', step: 0.5, min: 0, placeholder: 'e.g. 34', advanced: true }),
      n('h2', 'Jump height at second weight', { unit: 'cm', step: 0.1, min: 0, placeholder: 'e.g. 31', advanced: true }),
      n('load3Kg', 'Third added weight', { unit: 'kg', step: 0.5, min: 0, placeholder: 'e.g. 50', advanced: true }),
      n('h3', 'Jump height at third weight', { unit: 'cm', step: 0.1, min: 0, placeholder: 'e.g. 25', advanced: true }),
    ],
    primaryMetric: 'Load profile',
    primaryUnit: 'cm/kg',
    normKey: 'loaded',
    supportsVideo: false,
    coachingCues: ['Explode on every rep', 'Use a trap bar or dumbbells', 'Keep the dip fast'],
    commonFaults: ['Grinding slow jumps', 'Uneven load increments', 'Fatigue between loads'],
  },
  {
    id: 'repeated-hops',
    name: 'Repeated Hops',
    shortName: 'Repeated hops',
    description: 'Continuous hops for staying power — see how much height you keep.',
    protocolSteps: [
      'Perform 10–20 continuous hops on the spot.',
      'Keep each contact short and springy.',
      'Note how high you jump in the first few hops.',
      'Note how high you jump in the last few hops — the app works out how much you lost.',
    ],
    requiredInputs: [
      n('firstHopCm', 'Height on first hops', {
        unit: 'cm',
        step: 0.1,
        min: 0,
        placeholder: 'e.g. 41',
        help: 'How high you jumped in the first 2–3 hops of the set.',
      }),
      n('lastHopCm', 'Height on last hops', {
        unit: 'cm',
        step: 0.1,
        min: 0,
        placeholder: 'e.g. 32',
        help: 'How high you jumped in the final hops of the set.',
      }),
    ],
    optionalInputs: [
      n('hopCount', 'Number of hops', { step: 1, min: 1, placeholder: 'e.g. 15' }),
      n('rsiFirst', 'RSI, first hops', { step: 0.01, min: 0, placeholder: 'e.g. 1.8', advanced: true }),
      n('rsiLast', 'RSI, last hops', { step: 0.01, min: 0, placeholder: 'e.g. 1.4', advanced: true }),
      n('dropoffPct', 'Or drop-off directly', {
        unit: '%',
        step: 1,
        min: 0,
        placeholder: 'e.g. 22',
        advanced: true,
        help: 'Only if you already know the RSI drop-off figure.',
      }),
    ],
    primaryMetric: 'Height lost',
    primaryUnit: '%',
    normKey: 'rsi',
    supportsVideo: true,
    coachingCues: ['Stay on the balls of the feet', 'Quiet, fast contacts', 'Hold height late in the set'],
    commonFaults: ['Contacts getting long', 'Collapsing height', 'Losing rhythm'],
  },
];

export const getTest = (id: JumpTestId): JumpTest | undefined => JUMP_TESTS.find((t) => t.id === id);
