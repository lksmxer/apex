// Zustand store with localStorage persistence, plus JSON export/import.

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  AthleteProfile,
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

export function validateImport(data: unknown): { ok: boolean; reason?: string; payload?: ExportPayload } {
  if (typeof data !== 'object' || data === null) return { ok: false, reason: 'Not a valid JSON object.' };
  const p = data as Partial<ExportPayload>;
  if (p.app !== 'apex-vertical-jump-lab') return { ok: false, reason: 'Not an APEX export file.' };
  if (!Array.isArray(p.sessions) || !Array.isArray(p.workouts)) {
    return { ok: false, reason: 'Export is missing sessions or workouts.' };
  }
  return { ok: true, payload: p as ExportPayload };
}

export function applyImport(payload: ExportPayload) {
  useStore.setState({
    athlete: payload.athlete ?? null,
    sessions: payload.sessions ?? [],
    workouts: payload.workouts ?? [],
    program: payload.program ?? null,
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
      const setCount = b.sets ?? 1;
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
  if (/[",\n]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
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
