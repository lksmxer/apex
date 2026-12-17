import { describe, expect, it, vi } from 'vitest';

// Node 26 exposes an experimental global localStorage that warns when touched; Node 20/22 have none.
Object.defineProperty(globalThis, 'localStorage', { value: undefined, configurable: true });
const { applyImport, normalizeSets, toCsv, todayISO, useStore, validateImport, workoutsToCsvRows } =
  await import('./storage');

const validPayload = () => ({
  app: 'apex-vertical-jump-lab',
  schemaVersion: 1,
  exportedAt: '2026-12-17T10:00:00.000Z',
  athlete: {
    id: 'a',
    name: 'Demo Athlete',
    sport: 'volleyball',
    experience: 'intermediate',
    createdAt: '2026-12-01T00:00:00.000Z',
  },
  sessions: [
    {
      id: 's1',
      athleteId: 'a',
      testId: 'cmj',
      date: '2026-12-10',
      inputs: { jumpHeightCm: 40 },
      metrics: { jumpHeightCm: 40 },
    },
  ],
  workouts: [
    {
      id: 'w1',
      date: '2026-12-11',
      title: 'Power day',
      blocks: [{ id: 'b1', name: 'Back squat', sets: 3, reps: '5', load: '100 kg' }],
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
            blocks: [{ id: 'pb1', name: 'Countermovement jump' }],
            estimatedMinutes: 40,
            intent: '',
          },
        ],
      },
    ],
    focus: [],
    notes: [],
  },
  settings: { units: 'metric', schemaVersion: 1 },
});

describe('validateImport', () => {
  it('accepts a well-formed export', () => {
    const r = validateImport(validPayload());
    expect(r.ok).toBe(true);
    expect(r.payload?.sessions).toHaveLength(1);
  });

  it('rejects non-objects and other apps', () => {
    expect(validateImport(null).ok).toBe(false);
    expect(validateImport({ app: 'other' }).ok).toBe(false);
  });

  it('rejects a workout without a blocks array', () => {
    const p = validPayload() as any;
    p.workouts = [{ id: 'w1', date: '2026-12-11', title: 'Power day' }];
    const r = validateImport(p);
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/workout/i);
  });

  it('rejects a program with no weeks', () => {
    const p = validPayload() as any;
    p.program = { id: 'p1', title: 'Block', weeks: [] };
    expect(validateImport(p).ok).toBe(false);
  });

  it('rejects a week whose sessions have no blocks array', () => {
    const p = validPayload() as any;
    p.program.weeks[0].sessions[0].blocks = null;
    expect(validateImport(p).ok).toBe(false);
  });

  it('rejects a program without a notes array', () => {
    const p = validPayload() as any;
    delete p.program.notes;
    const r = validateImport(p);
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/program/i);
  });

  it('rejects a program session whose blocks contain a null entry', () => {
    const p = validPayload() as any;
    p.program.weeks[0].sessions[0].blocks = [null];
    expect(validateImport(p).ok).toBe(false);
  });

  it('rejects a block whose optional field has the wrong type', () => {
    const p = validPayload() as any;
    p.workouts[0].blocks[0].load = {};
    expect(validateImport(p).ok).toBe(false);
  });

  it('rejects an athlete with a non-string position, non-string sport or non-numeric height', () => {
    const a = validPayload() as any;
    a.athlete.position = 42;
    expect(validateImport(a).ok).toBe(false);
    const b = validPayload() as any;
    b.athlete.sport = {};
    expect(validateImport(b).ok).toBe(false);
    const c = validPayload() as any;
    c.athlete.heightCm = '190';
    expect(validateImport(c).ok).toBe(false);
  });

  it('accepts null optional athlete numbers from older exports and drops them on apply', () => {
    const p = validPayload() as any;
    p.athlete.heightCm = 190.5;
    p.athlete.standingReachCm = null;
    p.athlete.bodyMassKg = null;
    const r = validateImport(p);
    expect(r.ok).toBe(true);
    applyImport(r.payload!);
    const a = useStore.getState().athlete!;
    expect(a.heightCm).toBe(190.5);
    expect(a.standingReachCm).toBeUndefined();
    expect(a.bodyMassKg).toBeUndefined();
    expect(JSON.stringify(a)).not.toContain(':null');
  });

  it('rejects an athlete with an unknown sport, experience or handedness', () => {
    const a = validPayload() as any;
    a.athlete.sport = 'golf';
    expect(validateImport(a).ok).toBe(false);
    const b = validPayload() as any;
    b.athlete.experience = 'pro';
    expect(validateImport(b).ok).toBe(false);
    const c = validPayload() as any;
    c.athlete.handedness = 'both';
    expect(validateImport(c).ok).toBe(false);
  });

  it('rejects a program session whose display fields have the wrong type', () => {
    const a = validPayload() as any;
    a.program.weeks[0].sessions[0].dayLabel = {};
    expect(validateImport(a).ok).toBe(false);
    const b = validPayload() as any;
    b.program.weeks[0].sessions[0].intent = {};
    expect(validateImport(b).ok).toBe(false);
    const c = validPayload() as any;
    c.program.weeks[0].sessions[0].estimatedMinutes = '40';
    expect(validateImport(c).ok).toBe(false);
  });

  it('rejects a block with zero, negative or huge sets', () => {
    for (const sets of [-1, 0, 1e9, 2.5]) {
      const p = validPayload() as any;
      p.workouts[0].blocks[0].sets = sets;
      expect(validateImport(p).ok, `sets ${sets}`).toBe(false);
    }
  });

  it('rejects a workout with non-numeric readiness or non-string notes', () => {
    const a = validPayload() as any;
    a.workouts[0].readiness = 'high';
    expect(validateImport(a).ok).toBe(false);
    const b = validPayload() as any;
    b.workouts[0].notes = {};
    expect(validateImport(b).ok).toBe(false);
  });

  it('rejects a program week with an unknown theme', () => {
    const p = validPayload() as any;
    p.program.weeks[0].theme = 'peak';
    const r = validateImport(p);
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/program/i);
  });

  it('rejects two sessions or two workouts sharing an id', () => {
    const a = validPayload() as any;
    a.sessions.push({ ...a.sessions[0] });
    const ra = validateImport(a);
    expect(ra.ok).toBe(false);
    expect(ra.reason).toMatch(/same id/i);
    const b = validPayload() as any;
    b.workouts.push({ ...b.workouts[0], blocks: [] });
    expect(validateImport(b).ok).toBe(false);
  });

  it('rejects duplicate block ids in a workout or a program session', () => {
    const a = validPayload() as any;
    a.workouts[0].blocks.push({ ...a.workouts[0].blocks[0] });
    const ra = validateImport(a);
    expect(ra.ok).toBe(false);
    expect(ra.reason).toMatch(/same id/i);
    const b = validPayload() as any;
    b.program.weeks[0].sessions[0].blocks.push({ ...b.program.weeks[0].sessions[0].blocks[0] });
    expect(validateImport(b).ok).toBe(false);
  });

  it('rejects two program sessions sharing an id', () => {
    const p = validPayload() as any;
    p.program.weeks[0].sessions.push({ ...p.program.weeks[0].sessions[0] });
    expect(validateImport(p).ok).toBe(false);
  });

  it('rejects session metrics that are not numbers', () => {
    const p = validPayload() as any;
    p.sessions[0].metrics = { jumpHeightCm: '40' };
    expect(validateImport(p).ok).toBe(false);
  });

  it('rejects a file from a newer schema version', () => {
    const p = validPayload() as any;
    p.schemaVersion = 99;
    expect(validateImport(p).ok).toBe(false);
  });
});

describe('normalizeSets', () => {
  it('keeps whole counts 1..100 and drops anything else', () => {
    expect(normalizeSets(2)).toBe(2);
    expect(normalizeSets(100)).toBe(100);
    for (const bad of [0, -1, 1.5, 1e9, '3', null, undefined, NaN]) {
      expect(normalizeSets(bad), String(bad)).toBeUndefined();
    }
  });
});

describe('CSV export', () => {
  it('falls back to one row for legacy zero or negative sets instead of dropping the exercise', () => {
    const rows = workoutsToCsvRows([
      {
        id: 'w',
        date: '2026-12-01',
        title: 't',
        blocks: [
          { id: 'b1', name: 'Squat', sets: 0 },
          { id: 'b2', name: 'Row', sets: -1 },
        ],
      },
    ]);
    expect(rows).toHaveLength(2);
  });

  it('falls back to one row for a huge legacy sets value instead of looping', () => {
    const rows = workoutsToCsvRows([
      { id: 'w', date: '2026-12-01', title: 't', blocks: [{ id: 'b1', name: 'Squat', sets: 1e9 }] },
    ]);
    expect(rows).toHaveLength(1);
  });

  it('expands one row per set', () => {
    const rows = workoutsToCsvRows([
      {
        id: 'w',
        date: '2026-12-01',
        title: 't',
        blocks: [{ id: 'b', name: 'Squat', sets: 2, reps: '5', load: '100 kg', rpe: '8' }],
      },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[1].set).toBe('2');
  });

  it('neutralises formula starts and quotes commas', () => {
    const csv = toCsv([
      {
        date: '2026-12-01',
        exercise: 'Squat',
        set: '1',
        reps: '5',
        weight: '100',
        rpe: '8',
        notes: '=HYPERLINK("http://x","click")',
      },
    ]);
    expect(csv.split('\n')[1]).toContain(`"'=HYPERLINK(""http://x"",""click"")"`);
  });

  it('neutralises a leading tab, full-width equals and quotes a carriage return', () => {
    const row = (notes: string) => ({ date: '2026-12-01', exercise: 'Squat', set: '1', reps: '5', weight: '100', rpe: '8', notes });
    expect(toCsv([row('\t=1+1')]).split('\n')[1]).toContain(`"'\t=1+1"`);
    expect(toCsv([row('＝1+1')]).split('\n')[1]).toContain(`'＝1+1`);
    expect(toCsv([row('a\rb')]).split('\n')[1]).toContain('"a\rb"');
  });
});

describe('todayISO', () => {
  it('returns the local calendar date, not the UTC date, late in the evening', () => {
    const prevTZ = process.env.TZ;
    process.env.TZ = 'America/Los_Angeles';
    vi.useFakeTimers();
    try {
      const lateEvening = new Date(2026, 11, 17, 23, 30, 0); // 23:30 in Los Angeles is already the 18th in UTC
      vi.setSystemTime(lateEvening);
      expect(lateEvening.toISOString().slice(0, 10)).toBe('2026-12-18');
      expect(todayISO()).toBe('2026-12-17');
    } finally {
      vi.useRealTimers();
      if (prevTZ === undefined) delete process.env.TZ;
      else process.env.TZ = prevTZ;
    }
  });
});
