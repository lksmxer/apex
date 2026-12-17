import { describe, expect, it } from 'vitest';
import { collectDeficitMetrics, runDeficitAnalysis } from './deficitEngine';
import { demoAthlete, demoSessions } from './seed';

describe('runDeficitAnalysis — reactive evidence', () => {
  it('uses the RSI sentence and 80% confidence when RSI is below 1.0', () => {
    const r = runDeficitAnalysis({ djRsi: 0.83, djContactTimeMs: 265 });
    expect(r.primary?.id).toBe('reactive');
    expect(r.primary?.evidence).toContain('Drop-jump RSI is 0.83 m/s');
    expect(r.primary?.confidence).toBe(80);
  });

  it('uses the contact-time sentence when only the contact time is slow', () => {
    const r = runDeficitAnalysis({ djRsi: 1.2, djContactTimeMs: 280 });
    expect(r.primary?.id).toBe('reactive');
    expect(r.primary?.evidence).toContain('ground contact time is 280 ms');
    expect(r.primary?.evidence).not.toContain('below the 1.0');
    expect(r.primary?.confidence).toBe(75);
  });

  it('does not flag reactive when RSI is good and contact time is fast', () => {
    const r = runDeficitAnalysis({ djRsi: 1.6, djContactTimeMs: 220 });
    expect(r.all.map((x) => x.deficit.id)).not.toContain('reactive');
  });
});

describe('collectDeficitMetrics with the demo athlete', () => {
  it('names reactive as primary (80%) and arm swing as secondary (64%)', () => {
    const r = runDeficitAnalysis(collectDeficitMetrics(demoSessions, demoAthlete));
    expect(r.primary?.id).toBe('reactive');
    expect(r.primary?.confidence).toBe(80);
    expect(r.secondary.map((d) => d.id)).toEqual(['arm-swing']);
    expect(r.secondary[0].confidence).toBe(64);
  });

  it('returns the no-deficit fallback when nothing is measured', () => {
    const r = runDeficitAnalysis(collectDeficitMetrics([], null));
    expect(r.primary?.id).toBe('none');
    expect(r.secondary).toEqual([]);
  });
});
