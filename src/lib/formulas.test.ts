import { describe, it, expect } from 'vitest';
import {
  jumpHeightFromFlightTime,
  jumpHeightCmFromFlightTimeMs,
  reactiveStrengthIndex,
  rsiMod,
  sscEfficiency,
  sscDifference,
  bilateralDeficitIndex,
  asymmetry,
  peakPowerSayers,
  e1RM,
  fitLoadedJumpFV,
  cmToInches,
  inchesToCm,
} from './formulas';

describe('jumpHeightFromFlightTime', () => {
  it('computes h = g·t²/8', () => {
    expect(jumpHeightFromFlightTime(0.5)).toBeCloseTo(0.3065625, 6);
  });

  it('converts ms → cm', () => {
    expect(jumpHeightCmFromFlightTimeMs(500)).toBeCloseTo(30.65625, 4);
  });
});

describe('reactive strength index', () => {
  it('jh / contact time', () => {
    expect(reactiveStrengthIndex(0.3, 0.2)).toBeCloseTo(1.5);
  });

  it('returns 0 for zero contact time', () => {
    expect(reactiveStrengthIndex(0.3, 0)).toBe(0);
  });

  it('rsiMod', () => {
    expect(rsiMod(0.4, 0.5)).toBeCloseTo(0.8);
  });
});

describe('SSC', () => {
  it('efficiency', () => {
    expect(sscEfficiency(45, 40)).toBeCloseTo(12.5);
  });

  it('difference', () => {
    expect(sscDifference(45, 40)).toBe(5);
  });

  it('efficiency is 0 when SJ is 0', () => {
    expect(sscEfficiency(45, 0)).toBe(0);
  });
});

describe('bilateral deficit & asymmetry', () => {
  it('bilateral deficit index', () => {
    expect(bilateralDeficitIndex(30, 30, 50)).toBeCloseTo(-20);
  });

  it('asymmetry', () => {
    expect(asymmetry(40, 50)).toBeCloseTo(20);
  });

  it('asymmetry equal sides is 0', () => {
    expect(asymmetry(40, 40)).toBe(0);
  });
});

describe('peak power', () => {
  it('Sayers equation', () => {
    expect(peakPowerSayers(40, 80)).toBeCloseTo(60.7 * 40 + 45.3 * 80 - 2055);
  });
});

describe('e1RM', () => {
  it('Epley', () => {
    expect(e1RM(100, 5)).toBeCloseTo(100 * (1 + 5 / 30));
  });
});

describe('loaded jump FV', () => {
  it('fits a line through (0,40),(20,34),(40,28)', () => {
    const fv = fitLoadedJumpFV([
      { loadKg: 0, heightCm: 40 },
      { loadKg: 20, heightCm: 34 },
      { loadKg: 40, heightCm: 28 },
    ]);
    expect(fv).not.toBeNull();
    expect(fv!.slope).toBeCloseTo(-0.3, 5);
    expect(fv!.intercept).toBeCloseTo(40, 5);
    expect(fv!.f0).toBeCloseTo(133.333, 2);
  });

  it('returns null for fewer than 2 points', () => {
    expect(fitLoadedJumpFV([{ loadKg: 0, heightCm: 40 }])).toBeNull();
  });
});

describe('unit conversions', () => {
  it('cm → inches', () => {
    expect(cmToInches(2.54)).toBeCloseTo(1);
  });

  it('inches → cm', () => {
    expect(inchesToCm(1)).toBeCloseTo(2.54);
  });
});
