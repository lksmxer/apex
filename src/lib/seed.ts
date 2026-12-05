// Demo athlete + sessions + program + workouts. Loaded only on user request.

import { subDays, format } from 'date-fns';
import type {
  AthleteProfile,
  JumpSession,
  Program,
  Workout,
  ExerciseBlock,
} from './types';
import { MetricKeys } from './types';
import { generateProgram } from './programGenerator';

const date = (daysAgo: number): string => format(subDays(new Date(), daysAgo), 'yyyy-MM-dd');

export const demoAthlete: AthleteProfile = {
  id: 'demo-athlete',
  name: 'Demo Athlete',
  sport: 'volleyball',
  position: 'outside',
  heightCm: 190,
  standingReachCm: 246,
  bodyMassKg: 84,
  experience: 'intermediate',
  handedness: 'right',
  createdAt: new Date().toISOString(),
};

// CMJ 40 cm, Abalakov 46 cm (arm swing 6 cm → deficit), DJ low RSI.
export const demoSessions: JumpSession[] = [
  {
    id: 'demo-cmj',
    athleteId: demoAthlete.id,
    testId: 'cmj',
    date: date(14),
    inputs: { flightTimeMs: 571 },
    metrics: {
      [MetricKeys.jumpHeightCm]: 40.0,
      [MetricKeys.rsiMod]: 0.78,
      [MetricKeys.peakPowerW]: 4260,
    },
    notes: 'Filmed at 120 fps.',
  },
  {
    id: 'demo-abalakov',
    athleteId: demoAthlete.id,
    testId: 'abalakov',
    date: date(14),
    inputs: { flightTimeMs: 613 },
    metrics: {
      [MetricKeys.jumpHeightCm]: 46.0,
      [MetricKeys.peakPowerW]: 4600,
    },
    notes: 'Arm swing feels late.',
  },
  {
    id: 'demo-dj',
    athleteId: demoAthlete.id,
    testId: 'dj',
    date: date(7),
    inputs: { contactTimeMs: 265, flightTimeMs: 424, boxHeightCm: 35 },
    metrics: {
      [MetricKeys.jumpHeightCm]: 22.0,
      [MetricKeys.contactTimeMs]: 265,
      [MetricKeys.rsi]: 0.83,
    },
    notes: 'Long ground contact off the 35 cm box.',
  },
];

export const demoProgram: Program = generateProgram({
  sport: 'volleyball',
  position: 'outside',
  experience: 'intermediate',
  daysPerWeek: 4,
  equipment: 'full gym',
  deficitIds: ['reactive', 'arm-swing'],
  blockLength: 6,
  athleteName: demoAthlete.name,
});

const wBlock = (
  name: string,
  sets: number,
  reps: string,
  load: string,
  rpe: string,
): ExerciseBlock => ({
  id: `demo-${name.toLowerCase().replace(/\s+/g, '-')}`,
  name,
  sets,
  reps,
  load,
  rpe,
  rest: '2–3 min',
});

export const demoWorkouts: Workout[] = [
  {
    id: 'demo-workout-1',
    date: date(6),
    title: 'Power day',
    readiness: 4,
    blocks: [
      wBlock('Countermovement jump', 3, '3', '—', '8'),
      wBlock('Depth jump', 3, '3', '30 cm box', '8'),
      wBlock('Trap-bar jump', 3, '3', '20 kg', '8'),
    ],
    notes: 'Felt springy. Contacts were short.',
  },
  {
    id: 'demo-workout-2',
    date: date(3),
    title: 'Strength day',
    readiness: 3,
    blocks: [
      wBlock('Back squat', 4, '5', '100 kg', '8'),
      wBlock('Romanian deadlift', 3, '8', '90 kg', '7'),
      wBlock('Split squat', 3, '6/side', '24 kg', '7'),
    ],
    notes: 'Top set at RPE 8 — progress next block.',
  },
];

export const demoData = {
  athlete: demoAthlete,
  sessions: demoSessions,
  program: demoProgram,
  workouts: demoWorkouts,
};
