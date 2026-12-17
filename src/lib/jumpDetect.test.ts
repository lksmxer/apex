import { describe, expect, it } from 'vitest';
import { findFlightsFromLift, medianFilter } from './jumpDetect';

describe('medianFilter', () => {
  it('removes a one-frame spike', () => {
    expect(medianFilter([0, 0, 100, 0, 0])).toEqual([0, 0, 0, 0, 0]);
  });

  it('keeps a sustained run', () => {
    const out = medianFilter([0, 0, 5, 6, 7, 8, 0, 0]);
    expect(out.slice(2, 6)).toEqual([5, 6, 7, 7]);
  });
});

describe('findFlightsFromLift', () => {
  it('finds a single flight and its height from flight time', () => {
    const lift = new Array(100).fill(0);
    for (let i = 20; i <= 52; i++) lift[i] = 18; // airborne frames 20..52
    const flights = findFlightsFromLift(lift, 60, 4);
    expect(flights).toHaveLength(1);
    const fl = flights[0];
    expect(fl.takeoffFrame).toBe(19);
    expect(fl.landingFrame).toBe(53);
    expect(fl.flightFrames).toBe(34);
    const t = 34 / 60;
    expect(fl.flightMs).toBeCloseTo(t * 1000, 6);
    expect(fl.heightCm).toBeCloseTo((9.81 * t * t) / 8 * 100, 4);
    expect(fl.peakLiftPx).toBe(18);
  });

  it('finds two flights separated by ground contact', () => {
    const lift = new Array(120).fill(0);
    for (let i = 10; i <= 34; i++) lift[i] = 15;
    for (let i = 50; i <= 79; i++) lift[i] = 22;
    const flights = findFlightsFromLift(lift, 60, 4);
    expect(flights).toHaveLength(2);
    expect(flights[0].takeoffFrame).toBe(9);
    expect(flights[0].landingFrame).toBe(35);
    expect(flights[1].takeoffFrame).toBe(49);
    expect(flights[1].landingFrame).toBe(80);
    expect(flights[1].heightCm).toBeGreaterThan(flights[0].heightCm);
  });

  it('bridges a one-frame drop-out inside a flight', () => {
    const lift = new Array(60).fill(0);
    for (let i = 10; i <= 30; i++) lift[i] = 12;
    lift[20] = 0;
    const flights = findFlightsFromLift(lift, 60, 4);
    expect(flights).toHaveLength(1);
    expect(flights[0].takeoffFrame).toBe(9);
    expect(flights[0].landingFrame).toBe(31);
  });

  it('ignores a blip too short to be a jump (under 4 cm)', () => {
    const lift = new Array(60).fill(0);
    lift[10] = 10;
    lift[11] = 10;
    expect(findFlightsFromLift(lift, 30, 4)).toHaveLength(0);
  });
});
