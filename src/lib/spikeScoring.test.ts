import { describe, expect, it } from 'vitest';
import {
  TECHNIQUE_DIMENSIONS,
  TOTAL_CHECKS,
  recommendStyle,
  scoreTechnique,
  spikeNumbers,
} from './spikeScoring';
import type { CheckAnswer } from './spikeScoring';

const answers = (value: CheckAnswer) =>
  Object.fromEntries(TECHNIQUE_DIMENSIONS.flatMap((d) => d.checks.map((c) => [c.id, value]))) as Record<string, CheckAnswer>;

describe('spikeScoring', () => {
  it('the six dimensions add up to 100 and the checklist has 12 checks', () => {
    expect(TECHNIQUE_DIMENSIONS.reduce((s, d) => s + d.max, 0)).toBe(100);
    expect(TOTAL_CHECKS).toBe(12);
    expect(TECHNIQUE_DIMENSIONS.every((d) => d.checks.length === 2 && d.drill && d.cue)).toBe(true);
  });

  it('all yes gives 100 with no gaps', () => {
    const r = scoreTechnique(answers('yes'));
    expect(r.score).toBe(100);
    expect(r.answered).toBe(12);
    expect(r.gaps).toHaveLength(0);
  });

  it('all partly gives 50; all no gives 0', () => {
    expect(scoreTechnique(answers('partly')).score).toBe(50);
    expect(scoreTechnique(answers('no')).score).toBe(0);
  });

  it('unanswered checks count as not yet done and are listed as gaps', () => {
    const r = scoreTechnique({});
    expect(r.score).toBe(0);
    expect(r.answered).toBe(0);
    expect(r.gaps).toHaveLength(6);
  });

  it('ranks the weakest area first and carries its drill and cue', () => {
    const a = answers('yes');
    a['arm-back'] = 'no'; // arm swing: one check missing, 12 of 24 (loses 12)
    a['penultimate-long'] = 'partly'; // braking step: 15 of 20 (loses 5)
    const r = scoreTechnique(a);
    expect(r.score).toBe(100 - 12 - 5);
    expect(r.gaps[0].key).toBe('arm-sequence');
    expect(r.gaps[0].missing).toEqual([TECHNIQUE_DIMENSIONS[2].checks[0].text]);
    expect(r.gaps[0].drill).toContain('Wall arm swings');
    expect(r.gaps[1].key).toBe('penultimate');
  });

  it('spike numbers: contact height, approach advantage, arm-swing contribution', () => {
    const n = spikeNumbers({ standingReachCm: 246, jumpHeightCm: 52, cmjCm: 40, abalakovCm: 46 });
    expect(n.contactHeightCm).toBe(298);
    expect(n.approachAdvantageCm).toBe(12);
    expect(n.armSwingContributionCm).toBe(6);
    expect(spikeNumbers({ standingReachCm: 246 }).contactHeightCm).toBeUndefined();
  });

  it('recommends bow and arrow for mobile shoulders and a big jump', () => {
    const r = recommendStyle({ position: 'outside', jumpHeightCm: 50, overheadMobility: 5, behindBackMobility: 5, armSwingStyle: 'not-sure' });
    expect(r.style).toBe('bow-and-arrow');
    expect(r.fallback).toBe(false);
  });

  it('recommends hybrid for a middle and straight high for a low jump or tight shoulders', () => {
    expect(recommendStyle({ position: 'middle', jumpHeightCm: 40, overheadMobility: 4, behindBackMobility: 4, armSwingStyle: 'not-sure' }).style).toBe('hybrid');
    expect(recommendStyle({ position: 'outside', jumpHeightCm: 30, overheadMobility: 4, behindBackMobility: 4, armSwingStyle: 'not-sure' }).style).toBe('straight-high');
    expect(recommendStyle({ position: 'outside', jumpHeightCm: 50, overheadMobility: 1, behindBackMobility: 1, armSwingStyle: 'not-sure' }).style).toBe('straight-high');
  });

  it('falls back to straight high when there is nothing to go on', () => {
    const r = recommendStyle({ position: 'other', armSwingStyle: 'not-sure' });
    expect(r.style).toBe('straight-high');
    expect(r.fallback).toBe(true);
  });
});
