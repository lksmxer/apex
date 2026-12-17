// 4/6/8-week training block builder. Sessions are exportable to the gym tracker.

import type { Deficit, Experience, ExerciseBlock, Program, Session, Sport, Week, WeekTheme } from './types';

export interface ProgramInput {
  sport: Sport;
  position?: string;
  experience: Experience;
  daysPerWeek: number; // 2–5
  equipment: 'bodyweight' | 'basic gym' | 'full gym';
  deficitIds: string[];
  blockLength: 4 | 6 | 8;
  athleteName?: string;
}

const id = (): string =>
  `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const block = (
  name: string,
  sets: number,
  reps: string,
  rest: string,
  intent: string,
  load?: string,
  notes?: string,
): ExerciseBlock => ({
  id: `ex-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).slice(2, 6)}`,
  name,
  sets,
  reps,
  load,
  rest,
  intent,
  notes,
});

const exerciseAvailable = (equipment: ProgramInput['equipment']): boolean => equipment !== 'bodyweight';

function buildSession(
  dayLabel: string,
  title: string,
  intent: string,
  blocks: ExerciseBlock[],
  minutes: number,
): Session {
  return { id: id(), dayLabel, title, intent, blocks, estimatedMinutes: minutes };
}

function powerDay(equipment: ProgramInput['equipment'], experience: Experience): Session {
  const sets = experience === 'advanced' ? 4 : 3;
  const blocks: ExerciseBlock[] = [
    block('Countermovement jump (max intent)', sets, '3', '2–3 min', 'Max intent, full recovery'),
    block('Depth jump', sets, '3', '2–3 min', 'Short contact, rebound up', '30–40 cm box'),
    block('Approach jump', sets, '3', '2–3 min', 'Game-speed run-up'),
  ];
  if (exerciseAvailable(equipment)) {
    blocks.push(block('Trap-bar jump', sets, '3', '2–3 min', 'Explode', '20–30% BM'));
  }
  blocks.push(block('Med-ball overhead throw', 3, '6', '90 s', 'Throw high and fast', '4–6 kg'));
  return buildSession('Day 1', 'Power', 'Max intent, full recovery between sets', blocks, 50);
}

function strengthDay(equipment: ProgramInput['equipment'], experience: Experience): Session {
  const squatReps = experience === 'novice' ? '6–8' : experience === 'advanced' ? '3–5' : '4–6';
  const blocks: ExerciseBlock[] = [];
  if (exerciseAvailable(equipment)) {
    blocks.push(
      block('Back squat', 4, squatReps, '3 min', 'RPE 7–8'),
      block('Romanian deadlift', 3, '6–8', '2 min', 'Controlled eccentric'),
      block('Split squat', 3, '6/side', '90 s', 'Upright torso'),
      block('Calf raise', 3, '10', '60 s', 'Full range'),
    );
  } else {
    blocks.push(
      block('Split squat (bodyweight)', 4, '8–12/side', '90 s', 'Slow eccentric'),
      block('Single-leg RDL (bodyweight)', 3, '8/side', '90 s', 'Hinge, balance'),
      block('Single-leg calf raise', 3, '12/side', '60 s', 'Pause at top'),
      block('Glute bridge march', 3, '10/side', '60 s', 'Hips tall'),
    );
  }
  blocks.push(block('Plank / dead bug', 3, '30–40 s', '60 s', 'Braced core'));
  return buildSession('Day 2', 'Strength', 'Heavy, controlled; rest fully', blocks, 60);
}

function reactiveDay(): Session {
  return buildSession(
    'Day 3',
    'Reactive',
    'Short, stiff ground contacts',
    [
      block('Pogo hops', 4, '10', '60–90 s', 'Stiff ankles, quiet landings'),
      block('Hurdle hops', 4, '5', '90 s', 'Rebound, don\u2019t sink'),
      block('Low-box depth jump', 4, '4', '2 min', 'Get off the floor fast', '20–30 cm box'),
      block('Single-leg hop', 3, '5/side', '90 s', 'Stick each landing'),
    ],
    40,
  );
}

function armSwingDay(equipment: ProgramInput['equipment']): Session {
  return buildSession(
    'Day 4',
    'Arm-swing / spike',
    'Build arm momentum and timing',
    [
      block('Bow-and-arrow arm-swing drill', 4, '5', '60 s', 'Arms down at plant, punch up'),
      block('Wall spike', 4, '6', '60 s', 'Reach high, snap through'),
      block('Med-ball rotational throw', 4, '5/side', '90 s', 'Rotate through trunk'),
    ].concat(
      exerciseAvailable(equipment)
        ? [block('Band pullover', 3, '12', '60 s', 'Stretch then pull down')]
        : [block('Prone Y-T-W raise', 3, '8', '60 s', 'Slow, controlled')],
    ),
    40,
  );
}

function conditioningDay(experience: Experience): Session {
  const sets = experience === 'novice' ? 4 : experience === 'advanced' ? 6 : 5;
  return buildSession(
    'Day 5',
    'Conditioning',
    'Maintain power while tired',
    [
      block('Repeated hops', sets, '10 contacts', '90 s', 'Keep contact time short'),
      block('Tempo runs', sets, '60–100 m', 'walk back', 'Controlled speed'),
      block('Jump circuit (submax)', 3, '5 each', '2 min', 'Stay springy, don\u2019t grind'),
    ],
    35,
  );
}

const THEME_LABEL: Record<WeekTheme, string> = {
  accumulation: 'Accumulation',
  intensification: 'Intensification',
  realization: 'Realization',
  deload: 'Deload',
};

type DayTemplate = 'power' | 'strength' | 'reactive' | 'arm-swing' | 'conditioning';

const FILL_ORDER: DayTemplate[] = ['power', 'strength', 'reactive', 'arm-swing', 'conditioning'];

function sessionFor(
  dayIndex: number,
  equipment: ProgramInput['equipment'],
  experience: Experience,
  deficitIds: string[],
  days: number,
): Session {
  const has = (d: string) => deficitIds.includes(d);
  const builders: Record<DayTemplate, () => Session> = {
    power: () => powerDay(equipment, experience),
    strength: () => strengthDay(equipment, experience),
    reactive: () => reactiveDay(),
    'arm-swing': () => armSwingDay(equipment),
    conditioning: () => conditioningDay(experience),
  };

  // Primary focus day, then the core pair so tight weeks keep both, then the remaining focus and fill
  // days; each day appears at most once and a week never exceeds the requested number of days.
  const order: DayTemplate[] = [];
  const add = (key: DayTemplate) => {
    if (order.length < days && !order.includes(key)) order.push(key);
  };
  if (has('reactive')) add('reactive');
  else if (has('concentric') || has('force')) add('strength');
  else if (has('arm-swing') || has('approach')) add('arm-swing');
  else if (has('conditioning')) add('conditioning');
  else add('power');
  add('power');
  add('strength');
  if (has('arm-swing') || has('approach')) add('arm-swing');
  if (has('conditioning')) add('conditioning');
  for (const key of FILL_ORDER) add(key);

  return builders[order[dayIndex % order.length]]();
}

export function generateProgram(input: ProgramInput): Program {
  const days = Math.max(2, Math.min(5, input.daysPerWeek));
  const focus = input.deficitIds.length > 0 ? input.deficitIds : ['none'];

  const weeks: Week[] = [];
  for (let w = 0; w < input.blockLength; w++) {
    const theme: WeekTheme =
      input.blockLength === 4
        ? w === 0
          ? 'accumulation'
          : w === 1
            ? 'intensification'
            : w === 2
              ? 'realization'
              : 'deload'
        : w < 2
          ? 'accumulation'
          : w < input.blockLength - 2
            ? 'intensification'
            : w === input.blockLength - 2
              ? 'realization'
              : 'deload';

    const sessions: Session[] = [];
    for (let d = 0; d < days; d++) {
      const s = sessionFor(d, input.equipment, input.experience, input.deficitIds, days);
      const rpe =
        theme === 'accumulation'
          ? '6–7'
          : theme === 'intensification'
            ? '7–8'
            : theme === 'realization'
              ? '8–9'
              : '6';
      sessions.push({ ...s, dayLabel: `Day ${d + 1}`, intent: `${s.intent} · RPE ${rpe}` });
    }
    weeks.push({ index: w + 1, theme, sessions });
  }

  const notes = [
    'Progression: add 2.5–5 kg to main lifts when all prescribed sets hit the top of the rep range at RPE ≤ 8.',
    'Weeks 1–2 accumulate volume at RPE 6–7; weeks 3–4 raise intensity; the second-to-last week is a realization/test week; the final week is deload or retest.',
    'Send any session to the Gym Tracker to log the work locally.',
  ];

  const sportLabel = input.sport === 'volleyball' ? 'Volleyball' : input.sport === 'basketball' ? 'Basketball' : 'General';

  return {
    id: id(),
    title: `${sportLabel} jump block · ${input.blockLength} weeks · ${days} days/week`,
    sport: input.sport,
    weeks,
    focus,
    notes,
  };
}

export const DEFICIT_FOCUS_LABELS: Record<string, string> = {
  none: 'Maintain & progress',
  unilateral: 'Unilateral / asymmetry',
  'bilateral-deficit': 'Bilateral deficit',
  reactive: 'Reactive strength',
  concentric: 'Concentric strength',
  'ssc-elastic': 'Elastic power',
  approach: 'Approach technique',
  'approach-speed': 'Approach speed',
  'arm-swing': 'Arm swing',
  force: 'Force expression',
  velocity: 'Velocity / elastic',
  conditioning: 'Conditioning',
};

export const programFocusLabel = (focus: string[]): string =>
  focus.length === 0 || focus[0] === 'none'
    ? 'Maintain & progress'
    : focus.map((f) => DEFICIT_FOCUS_LABELS[f] ?? f).join(' · ');
