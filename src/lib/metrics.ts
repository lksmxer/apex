// Turns raw test inputs into canonical metric keys (MetricKeys) for a single test.
// Cross-test derived metrics (SSC efficiency, arm-swing contribution, approach
// advantage) are computed in results/deficitEngine from multiple sessions.

import type { AthleteProfile, JumpTestId } from './types';
import { MetricKeys } from './types';
import {
  asymmetry,
  fitLoadedJumpFV,
  jumpHeightCmFromFlightTimeMs,
  peakPowerSayers,
  reactiveStrengthIndex,
  rsiMod,
} from './formulas';

/** Raw input keys used by the test runner's manual form and video mode. */
export const InputKeys = {
  flightTimeMs: 'flightTimeMs',
  jumpHeightCm: 'jumpHeightCm',
  contactTimeMs: 'contactTimeMs',
  timeToTakeoffMs: 'timeToTakeoffMs',
  boxHeightCm: 'boxHeightCm',
  leftFlightMs: 'leftFlightMs',
  rightFlightMs: 'rightFlightMs',
  leftCm: 'leftCm',
  rightCm: 'rightCm',
  bilateralCm: 'bilateralCm',
  approachSpeedMps: 'approachSpeedMps',
  load0Kg: 'load0Kg',
  load1Kg: 'load1Kg',
  load2Kg: 'load2Kg',
  load3Kg: 'load3Kg',
  h0: 'h0',
  h1: 'h1',
  h2: 'h2',
  h3: 'h3',
  hopCount: 'hopCount',
  firstHopCm: 'firstHopCm',
  lastHopCm: 'lastHopCm',
  rsiFirst: 'rsiFirst',
  rsiLast: 'rsiLast',
  dropoffPct: 'dropoffPct',
} as const;

type Inputs = Record<string, number>;

const num = (v: number | undefined): number | undefined =>
  v !== undefined && Number.isFinite(v) ? v : undefined;

function heightCm(inputs: Inputs): number | undefined {
  const direct = num(inputs[InputKeys.jumpHeightCm]);
  if (direct && direct > 0) return direct;
  const ft = num(inputs[InputKeys.flightTimeMs]);
  if (ft && ft > 0) return jumpHeightCmFromFlightTimeMs(ft);
  return undefined;
}

function peakPower(inputs: Inputs, athlete: AthleteProfile | null | undefined, jh: number) {
  if (athlete?.bodyMassKg && jh > 0) return peakPowerSayers(jh, athlete.bodyMassKg);
  return undefined;
}

export function computeTestMetrics(
  testId: JumpTestId,
  inputs: Inputs,
  athlete?: AthleteProfile | null,
): Record<string, number> {
  const out: Record<string, number> = {};

  switch (testId) {
    case 'cmj':
    case 'abalakov':
    case 'sj': {
      const jh = heightCm(inputs);
      if (jh !== undefined) out[MetricKeys.jumpHeightCm] = jh;
      const tt = num(inputs[InputKeys.timeToTakeoffMs]);
      if (jh !== undefined && tt && tt > 0) out[MetricKeys.rsiMod] = rsiMod(jh / 100, tt / 1000);
      if (jh !== undefined && athlete?.bodyMassKg) {
        out[MetricKeys.peakPowerW] = peakPowerSayers(jh, athlete.bodyMassKg);
      }
      break;
    }
    case 'dj': {
      const ct = num(inputs[InputKeys.contactTimeMs]);
      if (ct !== undefined) out[MetricKeys.contactTimeMs] = ct;
      const jh = heightCm(inputs);
      if (jh !== undefined && ct && ct > 0) {
        out[MetricKeys.jumpHeightCm] = jh;
        out[MetricKeys.rsi] = reactiveStrengthIndex(jh / 100, ct / 1000);
      }
      break;
    }
    case 'single-leg': {
      const left = num(inputs[InputKeys.leftCm]) ?? (
        num(inputs[InputKeys.leftFlightMs]) && num(inputs[InputKeys.leftFlightMs])! > 0
          ? jumpHeightCmFromFlightTimeMs(num(inputs[InputKeys.leftFlightMs])!)
          : undefined
      );
      const right = num(inputs[InputKeys.rightCm]) ?? (
        num(inputs[InputKeys.rightFlightMs]) && num(inputs[InputKeys.rightFlightMs])! > 0
          ? jumpHeightCmFromFlightTimeMs(num(inputs[InputKeys.rightFlightMs])!)
          : undefined
      );
      if (left !== undefined) out[MetricKeys.leftCm] = left;
      if (right !== undefined) out[MetricKeys.rightCm] = right;
      if (left !== undefined && right !== undefined) {
        out[MetricKeys.asymmetryPct] = asymmetry(left, right);
      }
      break;
    }
    case 'approach': {
      const jh = heightCm(inputs);
      if (jh !== undefined) out[MetricKeys.jumpHeightCm] = jh;
      const speed = num(inputs[InputKeys.approachSpeedMps]);
      if (speed !== undefined) out[MetricKeys.approachSpeedMps] = speed;
      if (jh !== undefined && athlete?.bodyMassKg) {
        out[MetricKeys.peakPowerW] = peakPowerSayers(jh, athlete.bodyMassKg);
      }
      break;
    }
    case 'loaded': {
      const points: { loadKg: number; heightCm: number }[] = [];
      const loads = [
        inputs[InputKeys.load0Kg],
        inputs[InputKeys.load1Kg],
        inputs[InputKeys.load2Kg],
        inputs[InputKeys.load3Kg],
      ];
      const heights = [inputs[InputKeys.h0], inputs[InputKeys.h1], inputs[InputKeys.h2], inputs[InputKeys.h3]];
      for (let i = 0; i < 4; i++) {
        // The first point is bodyweight: missing load means 0 kg added.
        const l = i === 0 ? (num(loads[i]) ?? 0) : num(loads[i]);
        const h = num(heights[i]);
        if (l !== undefined && h !== undefined && h > 0) points.push({ loadKg: l, heightCm: h });
      }
      if (points.length > 0) out[MetricKeys.jumpHeightCm] = points[0].heightCm;
      const fv = fitLoadedJumpFV(points);
      if (fv) {
        out[MetricKeys.fvSlope] = fv.slope;
        out[MetricKeys.fvF0] = fv.f0;
        out[MetricKeys.fvPmax] = fv.pmaxEstimate;
      }
      break;
    }
    case 'repeated-hops': {
      const firstHop = num(inputs[InputKeys.firstHopCm]);
      const lastHop = num(inputs[InputKeys.lastHopCm]);
      const first = num(inputs[InputKeys.rsiFirst]);
      const last = num(inputs[InputKeys.rsiLast]);
      const dropoff = num(inputs[InputKeys.dropoffPct]);
      if (firstHop !== undefined && lastHop !== undefined && firstHop > 0) {
        // Height lost across the set — the same drop-off, from heights anyone can measure.
        out[MetricKeys.dropoffPct] = ((firstHop - lastHop) / firstHop) * 100;
      } else if (first !== undefined && last !== undefined && first > 0) {
        out[MetricKeys.rsi] = first;
        out[MetricKeys.dropoffPct] = ((first - last) / first) * 100;
      } else if (dropoff !== undefined) {
        out[MetricKeys.dropoffPct] = dropoff;
      }
      break;
    }
  }

  return out;
}
