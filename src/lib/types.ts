export type Sport = 'volleyball' | 'basketball' | 'other';

export type JumpTestId =
  | 'cmj'
  | 'abalakov'
  | 'sj'
  | 'dj'
  | 'single-leg'
  | 'approach'
  | 'loaded'
  | 'repeated-hops';

export type Experience = 'novice' | 'intermediate' | 'advanced';

export type Handedness = 'left' | 'right';

export interface AthleteProfile {
  id: string;
  name: string;
  sport: Sport;
  position?: string;
  heightCm?: number;
  standingReachCm?: number;
  bodyMassKg?: number;
  experience: Experience;
  handedness?: Handedness;
  createdAt: string;
}

export interface VideoMeta {
  duration: number;
  fps: number;
  takeoffFrame: number;
  landingFrame: number;
}

export interface JumpSession {
  id: string;
  athleteId: string;
  testId: JumpTestId;
  date: string;
  inputs: Record<string, number | string | boolean>;
  metrics: Record<string, number>;
  notes?: string;
  videoMeta?: VideoMeta;
}

export interface Deficit {
  id: string;
  severity: 'high' | 'medium' | 'low';
  title: string;
  evidence: string;
  intervention: string;
  confidence: number;
}

export interface DeficitReport {
  id: string;
  sessionIds: string[];
  primary: Deficit;
  secondary: Deficit[];
  createdAt: string;
}

export interface ExerciseBlock {
  id: string;
  name: string;
  sets?: number;
  reps?: string;
  load?: string;
  rpe?: string;
  rest?: string;
  intent?: string;
  notes?: string;
}

export interface Session {
  id: string;
  dayLabel: string;
  title: string;
  blocks: ExerciseBlock[];
  estimatedMinutes: number;
  intent: string;
}

export type WeekTheme = 'accumulation' | 'intensification' | 'realization' | 'deload';

export interface Week {
  index: number;
  theme: WeekTheme;
  sessions: Session[];
}

export interface Program {
  id: string;
  title: string;
  sport: Sport;
  weeks: Week[];
  focus: string[];
  notes: string[];
}

export interface Workout {
  id: string;
  date: string;
  title: string;
  blocks: ExerciseBlock[];
  readiness?: number;
  notes?: string;
}

export interface Settings {
  units: 'metric' | 'imperial';
  schemaVersion: number;
}

export const SCHEMA_VERSION = 1;

/** Canonical metric keys stored on JumpSession.metrics. */
export const MetricKeys = {
  jumpHeightCm: 'jumpHeightCm',
  contactTimeMs: 'contactTimeMs',
  rsi: 'rsi',
  rsiMod: 'rsiMod',
  timeToTakeoffMs: 'timeToTakeoffMs',
  leftCm: 'leftCm',
  rightCm: 'rightCm',
  asymmetryPct: 'asymmetryPct',
  bilateralDeficitPct: 'bilateralDeficitPct',
  peakPowerW: 'peakPowerW',
  sscEfficiencyPct: 'sscEfficiencyPct',
  armSwingContributionCm: 'armSwingContributionCm',
  approachAdvantageCm: 'approachAdvantageCm',
  approachSpeedMps: 'approachSpeedMps',
  dropoffPct: 'dropoffPct',
  fvSlope: 'fvSlope',
  fvF0: 'fvF0',
  fvPmax: 'fvPmax',
  e1rm: 'e1rm',
  contactHeightCm: 'contactHeightCm',
} as const;
