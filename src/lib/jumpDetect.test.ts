import { describe, expect, it } from 'vitest';
import { findFlightsFromLift, flightsFromSeries, medianFilter } from './jumpDetect';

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
    for (let i = 20; i <= 52; i++) lift[i] = 18; // 33 airborne frames at 60 fps
    const flights = findFlightsFromLift(lift, 60, 4);
    expect(flights).toHaveLength(1);
    const fl = flights[0];
    expect(fl.takeoffFrame).toBe(19);
    expect(fl.flightFrames).toBe(33);
    expect(fl.landingFrame).toBe(52);
    const t = 33 / 60;
    expect(fl.flightMs).toBeCloseTo(t * 1000, 6);
    expect(fl.heightCm).toBeCloseTo(((9.81 * t * t) / 8) * 100, 4);
    expect(fl.peakLiftPx).toBe(18);
  });

  it('finds two flights separated by ground contact', () => {
    const lift = new Array(120).fill(0);
    for (let i = 10; i <= 34; i++) lift[i] = 15; // 25 airborne frames
    for (let i = 50; i <= 79; i++) lift[i] = 22; // 30 airborne frames
    const flights = findFlightsFromLift(lift, 60, 4);
    expect(flights).toHaveLength(2);
    expect(flights[0].takeoffFrame).toBe(9);
    expect(flights[0].flightFrames).toBe(25);
    expect(flights[0].landingFrame).toBe(34);
    expect(flights[1].takeoffFrame).toBe(49);
    expect(flights[1].flightFrames).toBe(30);
    expect(flights[1].landingFrame).toBe(79);
    expect(flights[1].heightCm).toBeGreaterThan(flights[0].heightCm);
  });

  it('bridges a one-frame drop-out inside a flight', () => {
    const lift = new Array(60).fill(0);
    for (let i = 10; i <= 30; i++) lift[i] = 12;
    lift[20] = 0;
    const flights = findFlightsFromLift(lift, 60, 4);
    expect(flights).toHaveLength(1);
    expect(flights[0].takeoffFrame).toBe(9);
    expect(flights[0].flightFrames).toBe(21);
  });

  it('ignores a blip too short to be a jump (under 4 cm)', () => {
    const lift = new Array(60).fill(0);
    lift[10] = 10;
    lift[11] = 10;
    expect(findFlightsFromLift(lift, 30, 4)).toHaveLength(0);
  });

  it('drops physically impossible flights (longer than 1.2 s — zooms, walks, camera moves)', () => {
    const lift = new Array(400).fill(0);
    for (let i = 50; i <= 300; i++) lift[i] = 40; // 251 airborne frames at 30 fps ≈ 8.4 s
    expect(findFlightsFromLift(lift, 30, 4)).toHaveLength(0);
    // a real jump in the same clip still passes
    for (let i = 340; i <= 358; i++) lift[i] = 20; // 19 frames ≈ 0.63 s
    const ok = findFlightsFromLift(lift, 30, 4);
    expect(ok).toHaveLength(1);
    expect(ok[0].takeoffFrame).toBe(339);
  });
});

describe('flightsFromSeries with timestamps', () => {
  it('uses real media times, so a dropped frame does not stretch the flight', () => {
    // 30 captured samples at 60 fps, but one frame (between sample 14 and 15) was dropped.
    const lift = new Array(30).fill(0);
    for (let i = 8; i <= 27; i++) lift[i] = 12;
    const timesMs = lift.map((_, i) => ((i <= 14 ? i : i + 1) / 60) * 1000);
    const flights = flightsFromSeries(lift, timesMs, 60, 4, 1);
    expect(flights).toHaveLength(1);
    // takeoff between 7/60 and 8/60 s; landing between 28/60 and 29/60 s → 21/60 s of flight
    expect(flights[0].flightMs).toBeCloseTo((21 / 60) * 1000, 3);
  });

  it('bridges a pose-change dropout inside a flight only up to the bridge length', () => {
    const lift = new Array(80).fill(0);
    for (let i = 20; i <= 50; i++) lift[i] = 15;
    lift[30] = 0;
    lift[31] = 0;
    const timesMs = lift.map((_, i) => (i / 30) * 1000);
    expect(flightsFromSeries(lift, timesMs, 30, 4, 1)).toHaveLength(2); // 2-frame gap splits with bridge=1
    const bridged = flightsFromSeries(lift, timesMs, 30, 4, 2);
    expect(bridged).toHaveLength(1);
    expect(bridged[0].takeoffFrame).toBe(19);
    expect(bridged[0].landingFrame).toBe(50);
  });
});
