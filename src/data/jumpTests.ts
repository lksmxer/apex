// The eight jump test definitions: protocol, inputs, cues, faults.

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

const flightOrHeight: InputField[] = [
  n('flightTimeMs', 'Flight time', {
    unit: 'ms',
    step: 1,
    min: 0,
    placeholder: 'e.g. 560',
    help: 'Total time in the air. From video frame marking or a timing gate.',
  }),
  n('jumpHeightCm', 'Or jump height', {
    unit: 'cm',
    step: 0.1,
    min: 0,
    placeholder: 'e.g. 40',
    help: 'If you already know jump height, enter it directly.',
  }),
];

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
    requiredInputs: flightOrHeight,
    optionalInputs: [
      n('timeToTakeoffMs', 'Time to takeoff', {
        unit: 'ms',
        step: 1,
        min: 0,
        placeholder: 'e.g. 700',
        help: 'From start of dip to the instant of takeoff — enables RSI-mod.',
      }),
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
    requiredInputs: flightOrHeight,
    optionalInputs: [],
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
    requiredInputs: flightOrHeight,
    optionalInputs: [],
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
      'Minimize ground contact time.',
    ],
    requiredInputs: [
      n('contactTimeMs', 'Ground contact time', {
        unit: 'ms',
        step: 1,
        min: 0,
        placeholder: 'e.g. 220',
        help: 'Time on the ground between landing and takeoff.',
      }),
      ...flightOrHeight,
    ],
    optionalInputs: [
      n('boxHeightCm', 'Box height', { unit: 'cm', step: 5, min: 0, placeholder: 'e.g. 35' }),
    ],
    primaryMetric: 'RSI',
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
      n('leftFlightMs', 'Left leg flight time', {
        unit: 'ms',
        step: 1,
        min: 0,
        placeholder: 'e.g. 400',
      }),
      n('rightFlightMs', 'Right leg flight time', {
        unit: 'ms',
        step: 1,
        min: 0,
        placeholder: 'e.g. 420',
      }),
    ],
    optionalInputs: [
      n('leftCm', 'Left leg height', { unit: 'cm', step: 0.1, min: 0, placeholder: 'or height' }),
      n('rightCm', 'Right leg height', { unit: 'cm', step: 0.1, min: 0, placeholder: 'or height' }),
      n('bilateralCm', 'Bilateral CMJ height', {
        unit: 'cm',
        step: 0.1,
        min: 0,
        placeholder: 'for bilateral deficit',
        help: 'Your two-leg CMJ, to compute bilateral deficit index.',
      }),
    ],
    primaryMetric: 'Asymmetry',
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
    requiredInputs: flightOrHeight,
    optionalInputs: [
      n('approachSpeedMps', 'Approach speed', {
        unit: 'm/s',
        step: 0.1,
        min: 0,
        placeholder: 'e.g. 3.4',
        help: 'Optional: timed over 3–5 m before the plant.',
      }),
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
    description: 'CMJ/SJ with added load to build a force–velocity profile.',
    protocolSteps: [
      'Warm up with unloaded jumps.',
      'Jump with added load at 0%, 20%, 40% and 60% of body mass.',
      'Record jump height at each load.',
      'Rest fully between loads.',
    ],
    requiredInputs: [
      n('load0Kg', 'Load 0 (kg)', { step: 0.5, min: 0, placeholder: '0' }),
      n('h0', 'Height at load 0', { unit: 'cm', step: 0.1, min: 0, placeholder: 'e.g. 40' }),
      n('load1Kg', 'Load 1 (kg)', { step: 0.5, min: 0, placeholder: 'e.g. 17' }),
      n('h1', 'Height at load 1', { unit: 'cm', step: 0.1, min: 0, placeholder: 'e.g. 36' }),
    ],
    optionalInputs: [
      n('load2Kg', 'Load 2 (kg)', { step: 0.5, min: 0, placeholder: 'e.g. 34' }),
      n('h2', 'Height at load 2', { unit: 'cm', step: 0.1, min: 0, placeholder: 'e.g. 31' }),
      n('load3Kg', 'Load 3 (kg)', { step: 0.5, min: 0, placeholder: 'e.g. 50' }),
      n('h3', 'Height at load 3', { unit: 'cm', step: 0.1, min: 0, placeholder: 'e.g. 25' }),
    ],
    primaryMetric: 'FV profile',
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
    description: 'Continuous bilateral hops for reactive endurance.',
    protocolSteps: [
      'Perform 10–20 continuous bilateral hops.',
      'Keep contacts as short as possible.',
      'Record RSI for the first and last few hops.',
      'Note the drop-off across the set.',
    ],
    requiredInputs: [
      n('rsiFirst', 'RSI (first hops)', { step: 0.01, min: 0, placeholder: 'e.g. 1.8' }),
      n('rsiLast', 'RSI (last hops)', { step: 0.01, min: 0, placeholder: 'e.g. 1.4' }),
    ],
    optionalInputs: [
      n('hopCount', 'Hop count', { step: 1, min: 1, placeholder: 'e.g. 15' }),
      n('dropoffPct', 'Or drop-off %', {
        unit: '%',
        step: 1,
        min: 0,
        placeholder: 'e.g. 22',
        help: 'If you already know the RSI drop-off, enter it directly.',
      }),
    ],
    primaryMetric: 'Drop-off',
    primaryUnit: '%',
    normKey: 'rsi',
    supportsVideo: false,
    coachingCues: ['Stay on the balls of the feet', 'Quiet, fast contacts', 'Hold height late in the set'],
    commonFaults: ['Contacts getting long', 'Collapsing height', 'Losing rhythm'],
  },
];

export const getTest = (id: JumpTestId): JumpTest | undefined => JUMP_TESTS.find((t) => t.id === id);
