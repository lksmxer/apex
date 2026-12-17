import { describe, expect, it, vi } from 'vitest';

// Seed a fake localStorage with an old-style persisted store, then import the store fresh so the
// persist middleware really hydrates (and its merge hook runs).
const data = new Map<string, string>();
const fakeLocalStorage = {
  getItem: (k: string) => data.get(k) ?? null,
  setItem: (k: string, v: string) => void data.set(k, v),
  removeItem: (k: string) => void data.delete(k),
};

const legacyState = {
  athlete: {
    id: 'a',
    name: 'Legacy Athlete',
    sport: 'volleyball',
    position: 'Outside hitter',
    heightCm: null,
    standingReachCm: 246,
    bodyMassKg: null,
    experience: 'intermediate',
    handedness: 'right',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  sessions: [],
  workouts: [
    {
      id: 'w1',
      date: '2026-12-01',
      title: 'Old day',
      blocks: [
        { id: 'b1', name: 'Back squat', sets: 1e9, reps: '5' },
        { id: 'b2', name: 'Row', sets: 1.5, reps: '8' },
        { id: 'b3', name: 'Plank', sets: -1 },
      ],
    },
  ],
  program: {
    id: 'p1',
    title: 'Block',
    sport: 'volleyball',
    weeks: [
      {
        index: 1,
        theme: 'accumulation',
        sessions: [
          {
            id: 'ps1',
            dayLabel: 'Day 1',
            title: 'Power',
            intent: '',
            estimatedMinutes: 40,
            blocks: [{ id: 'pb1', name: 'Countermovement jump', sets: 2.5 }],
          },
        ],
      },
    ],
    focus: [],
    notes: [],
  },
  settings: { units: 'metric', schemaVersion: 1 },
};

data.set('apex-vjl-store', JSON.stringify({ state: legacyState, version: 1 }));
vi.stubGlobal('localStorage', fakeLocalStorage);
vi.stubGlobal('window', { localStorage: fakeLocalStorage });

const { useStore } = await import('./storage');

describe('store rehydrate', () => {
  it('normalises legacy persisted values when the store loads', () => {
    const s = useStore.getState();
    expect(s.athlete).not.toBeNull();
    expect(s.athlete?.heightCm).toBeUndefined();
    expect(s.athlete?.standingReachCm).toBe(246);
    expect(s.athlete?.bodyMassKg).toBeUndefined();
    expect(JSON.stringify(s.athlete)).not.toContain('null');
    expect(s.workouts[0].blocks.map((b) => b.sets)).toEqual([undefined, undefined, undefined]);
    expect(s.program?.weeks[0].sessions[0].blocks[0].sets).toBeUndefined();
  });
});
