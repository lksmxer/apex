import { describe, expect, it } from 'vitest';
import { computeTestMetrics } from './metrics';
import { MetricKeys } from './types';

describe('computeTestMetrics with athlete-friendly inputs', () => {
  it('drop jump: rebound height (cm) + time on the floor (ms) gives the rebound score', () => {
    const m = computeTestMetrics('dj', { jumpHeightCm: 30, contactTimeMs: 200 });
    expect(m[MetricKeys.rsi]).toBeCloseTo(1.5, 5);
    expect(m[MetricKeys.jumpHeightCm]).toBe(30);
  });

  it('repeated hops: first and last hop heights give the height lost', () => {
    const m = computeTestMetrics('repeated-hops', { firstHopCm: 40, lastHopCm: 30 });
    expect(m[MetricKeys.dropoffPct]).toBeCloseTo(25, 5);
  });

  it('repeated hops: RSI scores still work for coaches who have them', () => {
    const m = computeTestMetrics('repeated-hops', { rsiFirst: 2, rsiLast: 1.5 });
    expect(m[MetricKeys.dropoffPct]).toBeCloseTo(25, 5);
  });

  it('loaded jump: the bodyweight point needs no 0 kg load field', () => {
    const m = computeTestMetrics('loaded', { h0: 40, h1: 36, load1Kg: 17 });
    expect(m[MetricKeys.jumpHeightCm]).toBe(40);
    expect(m[MetricKeys.fvSlope]).toBeLessThan(0);
  });

  it('jump height entered directly wins over air time', () => {
    const m = computeTestMetrics('cmj', { jumpHeightCm: 40, flightTimeMs: 500 });
    expect(m[MetricKeys.jumpHeightCm]).toBe(40);
  });

  it('single-leg heights give the side difference', () => {
    const m = computeTestMetrics('single-leg', { leftCm: 30, rightCm: 34 });
    expect(m[MetricKeys.asymmetryPct]).toBeCloseTo((4 / 34) * 100, 4);
  });
});
