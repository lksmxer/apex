import { describe, expect, it } from 'vitest';
import { generateProgram } from './programGenerator';
import type { ProgramInput } from './programGenerator';
import type { Program as ProgramType } from './types';

const base: ProgramInput = {
  sport: 'volleyball',
  position: 'Outside hitter',
  experience: 'intermediate',
  daysPerWeek: 4,
  equipment: 'full gym',
  deficitIds: ['reactive', 'arm-swing'],
  blockLength: 6,
};

const titles = (p: ProgramType) => p.weeks[0].sessions.map((s) => s.title);

describe('generateProgram', () => {
  it('builds the demo block title and length', () => {
    const p = generateProgram(base);
    expect(p.title).toBe('Volleyball jump block · 6 weeks · 4 days/week');
    expect(p.weeks).toHaveLength(6);
    expect(p.weeks[0].sessions).toHaveLength(4);
  });

  it('gives the demo athlete four different days, including power and strength', () => {
    const t = titles(generateProgram(base));
    expect(new Set(t).size).toBe(4);
    expect(t).toContain('Power');
    expect(t).toContain('Strength');
    expect(t).toContain('Reactive');
    expect(t).toContain('Arm-swing / spike');
  });

  it('fills five reactive-only days with distinct days', () => {
    const t = titles(generateProgram({ ...base, daysPerWeek: 5, deficitIds: ['reactive'] }));
    expect(t).toHaveLength(5);
    expect(new Set(t).size).toBe(5);
    expect(t[0]).toBe('Reactive');
    expect(t).toContain('Power');
    expect(t).toContain('Strength');
  });

  it('includes the conditioning day when conditioning is a focus', () => {
    const t = titles(generateProgram({ ...base, daysPerWeek: 3, deficitIds: ['conditioning'] }));
    expect(new Set(t).size).toBe(3);
    expect(t).toContain('Conditioning');
  });

  it('keeps Power and Strength in a tight three-day plan with two focus deficits', () => {
    const t = titles(generateProgram({ ...base, daysPerWeek: 3 }));
    expect(new Set(t).size).toBe(3);
    expect(t).toContain('Reactive');
    expect(t).toContain('Power');
    expect(t).toContain('Strength');
  });

  it('keeps the focus day in a two-day conditioning-only or arm-swing-only plan', () => {
    expect(titles(generateProgram({ ...base, daysPerWeek: 2, deficitIds: ['conditioning'] }))).toEqual([
      'Conditioning',
      'Power',
    ]);
    expect(titles(generateProgram({ ...base, daysPerWeek: 2, deficitIds: ['arm-swing'] }))).toContain(
      'Arm-swing / spike',
    );
    expect(titles(generateProgram({ ...base, daysPerWeek: 2, deficitIds: ['approach'] }))).toContain(
      'Arm-swing / spike',
    );
  });

  it('changes the plan with experience (sets and squat reps)', () => {
    const first = (p: ProgramType, title: string) => p.weeks[0].sessions.find((s) => s.title === title)!;
    const novice = generateProgram({ ...base, experience: 'novice' });
    const advanced = generateProgram({ ...base, experience: 'advanced' });
    expect(first(advanced, 'Power').blocks[0].sets!).toBeGreaterThan(first(novice, 'Power').blocks[0].sets!);
    const squatReps = (p: ProgramType) => first(p, 'Strength').blocks.find((b) => b.name === 'Back squat')!.reps;
    expect(squatReps(advanced)).not.toBe(squatReps(novice));
  });

  it('keeps every day distinct for all deficit combinations and day counts', () => {
    const combos = [
      ['none'],
      ['reactive'],
      ['concentric'],
      ['force'],
      ['arm-swing'],
      ['approach'],
      ['conditioning'],
      ['reactive', 'arm-swing'],
      ['unilateral', 'concentric'],
      ['velocity', 'conditioning'],
    ];
    for (const deficitIds of combos) {
      for (let daysPerWeek = 2; daysPerWeek <= 5; daysPerWeek++) {
        const t = titles(generateProgram({ ...base, deficitIds, daysPerWeek, blockLength: 4 }));
        const label = `${deficitIds.join('+')} ${daysPerWeek}d`;
        expect(new Set(t).size, label).toBe(t.length);
        expect(t.length, label).toBe(daysPerWeek);
        if (daysPerWeek >= 3) {
          expect(t, label).toContain('Power');
          expect(t, label).toContain('Strength');
        }
      }
    }
  });

  it('uses bodyweight strength exercises when no equipment is available', () => {
    const sessions = generateProgram({ ...base, equipment: 'bodyweight', deficitIds: ['concentric'] }).weeks[0].sessions;
    const names = sessions.flatMap((s) => s.blocks.map((b) => b.name));
    expect(names).not.toContain('Back squat');
    expect(names).toContain('Split squat (bodyweight)');
  });
});
