// Zustand store with localStorage persistence, plus JSON export/import.

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { format } from 'date-fns';
import type {
  AthleteProfile,
  ExerciseBlock,
  JumpSession,
  Program,
  Settings,
  Workout,
} from './types';
import { SCHEMA_VERSION } from './types';
import { demoData } from './seed';

export interface AppState {
  athlete: AthleteProfile | null;
  sessions: JumpSession[];
  workouts: Workout[];
  program: Program | null;
  settings: Settings;

  setAthlete: (a: AthleteProfile) => void;
  addSession: (s: JumpSession) => void;
  deleteSession: (id: string) => void;
  addWorkout: (w: Workout) => void;
  updateWorkout: (w: Workout) => void;
  deleteWorkout: (id: string) => void;
  setProgram: (p: Program) => void;
  updateSettings: (s: Partial<Settings>) => void;
  loadDemo: () => void;
  clearAll: () => void;
}

/** Local calendar date (not UTC) for sessions and workouts, so evening tests stay on today's date. */
export const todayISO = (): string => format(new Date(), 'yyyy-MM-dd');

/** Whole set counts 1..100 only; older builds could store decimals, negatives or huge values. */
export const normalizeSets = (sets: unknown): number | undefined =>
  typeof sets === 'number' && Number.isInteger(sets) && sets >= 1 && sets <= 100 ? sets : undefined;

// Older builds stored NaN as null when a profile number was not numeric.
const normalizeAthlete = (a: AthleteProfile | null | undefined): AthleteProfile | null =>
  a
    ? {
        ...a,
        heightCm: a.heightCm ?? undefined,
        standingReachCm: a.standingReachCm ?? undefined,
        bodyMassKg: a.bodyMassKg ?? undefined,
      }
    : null;

const normalizeBlocks = (blocks: ExerciseBlock[]): ExerciseBlock[] =>
  blocks.map((b) => ({ ...b, sets: normalizeSets(b.sets) }));

const normalizeWorkouts = (workouts: Workout[]): Workout[] =>
  workouts.map((w) => (Array.isArray(w.blocks) ? { ...w, blocks: normalizeBlocks(w.blocks) } : w));

const normalizeProgram = (program: Program | null): Program | null =>
  program && Array.isArray(program.weeks)
    ? {
        ...program,
        weeks: program.weeks.map((w) => ({
          ...w,
          sessions: Array.isArray(w.sessions)
            ? w.sessions.map((se) =>
                Array.isArray(se.blocks) ? { ...se, blocks: normalizeBlocks(se.blocks) } : se,
              )
            : w.sessions,
        })),
      }
    : program;

const storage = () => {
  try {
    return createJSONStorage(() => window.localStorage);
  } catch {
    return undefined;
  }
};

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      athlete: null,
      sessions: [],
      workouts: [],
      program: null,
      settings: { units: 'metric', schemaVersion: SCHEMA_VERSION },

      setAthlete: (athlete) => set({ athlete }),
      addSession: (session) => set((s) => ({ sessions: [...s.sessions, session] })),
      deleteSession: (id) => set((s) => ({ sessions: s.sessions.filter((x) => x.id !== id) })),
      addWorkout: (workout) => set((s) => ({ workouts: [...s.workouts, workout] })),
      updateWorkout: (workout) =>
        set((s) => ({
          workouts: s.workouts.map((w) => (w.id === workout.id ? workout : w)),
        })),
      deleteWorkout: (id) => set((s) => ({ workouts: s.workouts.filter((w) => w.id !== id) })),
      setProgram: (program) => set({ program }),
      updateSettings: (settings) =>
        set((s) => ({ settings: { ...s.settings, ...settings } })),
      loadDemo: () =>
        set(() => ({
          athlete: demoData.athlete,
          sessions: demoData.sessions,
          program: demoData.program,
          workouts: demoData.workouts,
        })),
      clearAll: () =>
        set({
          athlete: null,
          sessions: [],
          workouts: [],
          program: null,
        }),
    }),
    {
      name: 'apex-vjl-store',
      version: SCHEMA_VERSION,
      storage: storage(),
      partialize: (s) => ({
        athlete: s.athlete,
        sessions: s.sessions,
        workouts: s.workouts,
        program: s.program,
        settings: s.settings,
      }),
      migrate: (persisted, version) => {
        // Future schema migrations live here.
        void version;
        return persisted as unknown as AppState;
      },
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppState>;
        return {
          ...current,
          ...p,
          athlete: p.athlete === undefined ? current.athlete : normalizeAthlete(p.athlete),
          workouts: Array.isArray(p.workouts) ? normalizeWorkouts(p.workouts) : current.workouts,
          program: p.program === undefined ? current.program : normalizeProgram(p.program),
        };
      },
    },
  ),
);

// ---------- export / import ----------

export interface ExportPayload {
  app: 'apex-vertical-jump-lab';
  schemaVersion: number;
  exportedAt: string;
  athlete: AthleteProfile | null;
  sessions: JumpSession[];
  workouts: Workout[];
  program: Program | null;
  settings: Settings;
}

export function exportSnapshot(state: AppState): ExportPayload {
  return {
    app: 'apex-vertical-jump-lab',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    athlete: state.athlete,
    sessions: state.sessions,
    workouts: state.workouts,
    program: state.program,
    settings: state.settings,
  };
}

export function exportJson(state: AppState): string {
  return JSON.stringify(exportSnapshot(state), null, 2);
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isFiniteNumber = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v);

const oneOf = (v: unknown, values: readonly string[]): boolean => typeof v === 'string' && values.includes(v);
const SPORTS = ['volleyball', 'basketball', 'other'];
const EXPERIENCES = ['novice', 'intermediate', 'advanced'];
const HANDEDNESS = ['left', 'right'];
const WEEK_THEMES = ['accumulation', 'intensification', 'realization', 'deload'];

const isOptionalString = (v: unknown): boolean => v === undefined || typeof v === 'string';
// A whole set count: 0 or negative would drop the block from CSV export, a huge value would loop.
const isSetCount = (v: unknown): boolean => normalizeSets(v) !== undefined;

const isBlock = (b: unknown): b is { id: string } =>
  isObj(b) &&
  typeof b.id === 'string' &&
  typeof b.name === 'string' &&
  (b.sets === undefined || isSetCount(b.sets)) &&
  isOptionalString(b.reps) &&
  isOptionalString(b.load) &&
  isOptionalString(b.rpe) &&
  isOptionalString(b.rest) &&
  isOptionalString(b.intent) &&
  isOptionalString(b.notes);

const hasUniqueIds = (items: { id: string }[]): boolean => new Set(items.map((i) => i.id)).size === items.length;

export function validateImport(data: unknown): { ok: boolean; reason?: string; payload?: ExportPayload } {
  if (!isObj(data)) return { ok: false, reason: 'Not a valid JSON object.' };
  const p = data as Record<string, unknown>;
  if (p.app !== 'apex-vertical-jump-lab') return { ok: false, reason: 'Not an APEX export file.' };
  if (typeof p.schemaVersion === 'number' && p.schemaVersion > SCHEMA_VERSION) {
    return { ok: false, reason: `This file was exported by a newer version (schema ${p.schemaVersion}).` };
  }
  if (!Array.isArray(p.sessions) || !Array.isArray(p.workouts)) {
    return { ok: false, reason: 'Export is missing sessions or workouts.' };
  }
  if (p.athlete !== undefined && p.athlete !== null) {
    const a = p.athlete;
    if (
      !isObj(a) ||
      typeof a.id !== 'string' ||
      typeof a.name !== 'string' ||
      !oneOf(a.sport, SPORTS) ||
      !oneOf(a.experience, EXPERIENCES) ||
      typeof a.createdAt !== 'string' ||
      (a.position !== undefined && typeof a.position !== 'string') ||
      (a.handedness !== undefined && !oneOf(a.handedness, HANDEDNESS)) ||
      (a.heightCm !== undefined && a.heightCm !== null && !isFiniteNumber(a.heightCm)) ||
      (a.standingReachCm !== undefined && a.standingReachCm !== null && !isFiniteNumber(a.standingReachCm)) ||
      (a.bodyMassKg !== undefined && a.bodyMassKg !== null && !isFiniteNumber(a.bodyMassKg))
    ) {
      return { ok: false, reason: 'The athlete in this file is malformed.' };
    }
  }
  const sessionIds = new Set<string>();
  for (const s of p.sessions) {
    if (
      !isObj(s) ||
      typeof s.id !== 'string' ||
      typeof s.testId !== 'string' ||
      typeof s.date !== 'string' ||
      !isObj(s.metrics) ||
      !Object.values(s.metrics).every(isFiniteNumber)
    ) {
      return { ok: false, reason: 'A session in this file is malformed.' };
    }
    if (sessionIds.has(s.id)) return { ok: false, reason: 'This file has two sessions with the same id.' };
    sessionIds.add(s.id);
  }
  const workoutIds = new Set<string>();
  for (const w of p.workouts) {
    if (
      !isObj(w) ||
      typeof w.id !== 'string' ||
      typeof w.title !== 'string' ||
      typeof w.date !== 'string' ||
      (w.readiness !== undefined && !isFiniteNumber(w.readiness)) ||
      (w.notes !== undefined && typeof w.notes !== 'string') ||
      !Array.isArray(w.blocks) ||
      !w.blocks.every(isBlock)
    ) {
      return { ok: false, reason: 'A workout in this file is malformed.' };
    }
    if (!hasUniqueIds(w.blocks)) {
      return { ok: false, reason: 'This file has a workout with two exercises sharing the same id.' };
    }
    if (workoutIds.has(w.id)) return { ok: false, reason: 'This file has two workouts with the same id.' };
    workoutIds.add(w.id);
  }
  if (p.program !== undefined && p.program !== null) {
    const g = p.program;
    if (
      !isObj(g) ||
      typeof g.title !== 'string' ||
      !Array.isArray(g.weeks) ||
      g.weeks.length === 0 ||
      !Array.isArray(g.notes) ||
      !g.notes.every((n) => typeof n === 'string')
    ) {
      return { ok: false, reason: 'The program in this file is malformed.' };
    }
    const programSessionIds = new Set<string>();
    for (const wk of g.weeks) {
      if (!isObj(wk) || typeof wk.index !== 'number' || !oneOf(wk.theme, WEEK_THEMES) || !Array.isArray(wk.sessions)) {
        return { ok: false, reason: 'The program in this file is malformed.' };
      }
      for (const se of wk.sessions) {
        if (
          !isObj(se) ||
          typeof se.id !== 'string' ||
          typeof se.dayLabel !== 'string' ||
          typeof se.title !== 'string' ||
          typeof se.intent !== 'string' ||
          !isFiniteNumber(se.estimatedMinutes) ||
          !Array.isArray(se.blocks) ||
          !se.blocks.every(isBlock)
        ) {
          return { ok: false, reason: 'The program in this file is malformed.' };
        }
        if (!hasUniqueIds(se.blocks)) {
          return { ok: false, reason: 'This file has a program session with two exercises sharing the same id.' };
        }
        if (programSessionIds.has(se.id)) {
          return { ok: false, reason: 'The program in this file has two sessions with the same id.' };
        }
        programSessionIds.add(se.id);
      }
    }
  }
  return { ok: true, payload: data as unknown as ExportPayload };
}

export function applyImport(payload: ExportPayload) {
  useStore.setState({
    athlete: normalizeAthlete(payload.athlete ?? null),
    sessions: payload.sessions ?? [],
    workouts: normalizeWorkouts(payload.workouts ?? []),
    program: normalizeProgram(payload.program ?? null),
    settings: payload.settings ?? { units: 'metric', schemaVersion: SCHEMA_VERSION },
  });
}

// ---------- CSV export (OpenGym-friendly) ----------

export interface CsvRow {
  date: string;
  exercise: string;
  set: string;
  reps: string;
  weight: string;
  rpe: string;
  notes: string;
}

export function workoutsToCsvRows(workouts: Workout[]): CsvRow[] {
  const rows: CsvRow[] = [];
  for (const w of workouts) {
    for (const b of w.blocks) {
      const setCount = normalizeSets(b.sets) ?? 1;
      for (let i = 1; i <= setCount; i++) {
        rows.push({
          date: w.date,
          exercise: b.name,
          set: String(i),
          reps: b.reps ?? '',
          weight: b.load ?? '',
          rpe: b.rpe ?? '',
          notes: w.notes ?? '',
        });
      }
    }
  }
  return rows;
}

const csvEscape = (v: string): string => {
  // A cell starting with = + - @ (or tab/newline, including full-width forms) can run as a formula in
  // Excel after trimming; a leading apostrophe keeps it text.
  const safe = /^[=+\-@\t\r\n\uFF1D\uFF0B\uFF0D\uFF20]/.test(v) ? `'${v}` : v;
  if (/[",\t\r\n]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`;
  return safe;
};

export function toCsv(rows: CsvRow[]): string {
  const header = ['date', 'exercise', 'set', 'reps', 'weight', 'rpe', 'notes'];
  const lines = [header.join(',')];
  for (const r of rows) {
    lines.push(
      [r.date, r.exercise, r.set, r.reps, r.weight, r.rpe, r.notes].map(csvEscape).join(','),
    );
  }
  return lines.join('\n');
}
