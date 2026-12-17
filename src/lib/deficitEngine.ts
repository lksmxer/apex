// Rule-based, explainable deficit diagnosis. Prioritized, never diagnoses injury.

import type { AthleteProfile, Deficit, JumpSession } from './types';
import { MetricKeys } from './types';
import type { FVProfile } from './formulas';
import { asymmetryBand, BASKETBALL_STANDING_IN } from './norms';
import { asymmetry, inchesToCm } from './formulas';

export interface DeficitMetrics {
  cmj?: number;
  sj?: number;
  abalakov?: number;
  djRsi?: number;
  djContactTimeMs?: number;
  left?: number;
  right?: number;
  asymmetryPct?: number;
  bilateralDeficitPct?: number;
  approach?: number;
  approachSpeedMps?: number;
  loadedFv?: FVProfile | null;
  repeatedHopDropoffPct?: number;
  positionNormCm?: number;
}

export interface DeficitRuleResult {
  deficit: Deficit;
  priority: number; // lower = more important
}

const D = (
  id: string,
  severity: Deficit['severity'],
  title: string,
  evidence: string,
  intervention: string,
  confidence: number,
): Deficit => ({ id, severity, title, evidence, intervention, confidence });

const S = (priority: number, deficit: Deficit): DeficitRuleResult => ({ deficit, priority });

const pc = (n: number): string => `${n.toFixed(1)}%`;
const cm = (n: number): string => `${n.toFixed(1)} cm`;

export function runDeficitAnalysis(metrics: DeficitMetrics): {
  primary: Deficit | null;
  secondary: Deficit[];
  all: DeficitRuleResult[];
} {
  const results: DeficitRuleResult[] = [];

  // 4. Unilateral / asymmetry (highest priority — screening flag, not injury)
  if (
    (metrics.asymmetryPct !== undefined && metrics.asymmetryPct > 10) ||
    (metrics.left !== undefined &&
      metrics.right !== undefined &&
      asymmetry(metrics.left, metrics.right) > 10)
  ) {
    const a = metrics.asymmetryPct ?? asymmetry(metrics.left!, metrics.right!);
    const band = asymmetryBand(a);
    results.push(
      S(
        1,
        D(
          'unilateral',
          a > 15 ? 'high' : 'medium',
          'Unilateral / asymmetry deficit',
          `Side-to-side asymmetry is ${pc(a)} (${band.label.toLowerCase()}). One leg is contributing less than the other.`,
          'Add split squats, single-leg RDLs, single-leg hops and unilateral landing control. Flag for screening if asymmetry persists.',
          a > 15 ? 85 : 70,
        ),
      ),
    );
  }
  if (metrics.bilateralDeficitPct !== undefined && Math.abs(metrics.bilateralDeficitPct) > 10) {
    const v = metrics.bilateralDeficitPct;
    results.push(
      S(
        1,
        D(
          'bilateral-deficit',
          'medium',
          'Bilateral deficit',
          `The sum of single-leg jumps exceeds the bilateral jump by ${pc(Math.abs(v))} (${v < 0 ? 'deficit' : 'facilitation'}).`,
          'Train both unilateral and bilateral force expression: split squats plus loaded bilateral jumps.',
          65,
        ),
      ),
    );
  }

  // 3. Reactive / stiffness
  const lowReactiveRsi = metrics.djRsi !== undefined && metrics.djRsi < 1.0;
  const slowContact = metrics.djContactTimeMs !== undefined && metrics.djContactTimeMs > 250;
  if (lowReactiveRsi || slowContact) {
    const ev = lowReactiveRsi
      ? `Drop-jump RSI is ${metrics.djRsi!.toFixed(2)} m/s — below the 1.0 "low reactive strength" mark.`
      : `Drop-jump ground contact time is ${Math.round(metrics.djContactTimeMs!)} ms — above the 250 ms fast-SSC target.`;
    results.push(
      S(
        2,
        D(
          'reactive',
          'high',
          'Reactive / stiffness deficit',
          ev,
          'Pogo and ankle-stiffness work, low-box depth jumps, short-contact hops, and RSI-focused sessions.',
          lowReactiveRsi ? 80 : 75,
        ),
      ),
    );
  }

  // 1. Concentric / strength
  if (metrics.cmj !== undefined && metrics.sj !== undefined) {
    const ssc = ((metrics.cmj - metrics.sj) / metrics.sj) * 100;
    const sjPctOfCmj = (metrics.sj / metrics.cmj) * 100;
    if (ssc < 5 || sjPctOfCmj < 85) {
      results.push(
        S(
          3,
          D(
            'concentric',
            'medium',
            'Concentric / strength deficit',
            `SSC efficiency is ${pc(ssc)} and SJ is ${pc(sjPctOfCmj)} of CMJ — the athlete gains little from the stretch-shortening cycle, so pure pushing strength is limiting.`,
            'Heavy squat patterns, paused squats, trap-bar deadlift, loaded SJ, and a strength block 2×/week.',
            72,
          ),
        ),
      );
    } else if (ssc > 20 && metrics.cmj < (metrics.positionNormCm ?? Infinity)) {
      // 2. SSC / elastic — elastic contribution exists but absolute power low
      results.push(
        S(
          4,
          D(
            'ssc-elastic',
            'medium',
            'SSC / elastic (absolute power) deficit',
            `SSC efficiency is a healthy ${pc(ssc)}, but absolute CMJ (${cm(metrics.cmj)}) sits below the position reference band (${cm(metrics.positionNormCm!)}).`,
            'CMJ with maximal intent, pogo hops, hurdle hops, depth jumps and approach jumps to raise absolute power.',
            70,
          ),
        ),
      );
    }
  }

  // 5. Approach / technique
  if (metrics.approach !== undefined && metrics.cmj !== undefined) {
    const adv = metrics.approach - metrics.cmj;
    if (adv < 10) {
      results.push(
        S(
          5,
          D(
            'approach',
            'medium',
            'Approach / technique deficit',
            `Approach jump is only ${adv.toFixed(1)} cm above CMJ (${cm(metrics.approach)} vs ${cm(metrics.cmj)}) — the run-up is not converting horizontal momentum into vertical impulse.`,
            '4-step approach rhythm, penultimate-step braking, arm-swing timing, and approach jump reps.',
            68,
          ),
        ),
      );
    }
  }
  if (metrics.approachSpeedMps !== undefined && metrics.approachSpeedMps < 3.0) {
    results.push(
      S(
        5,
        D(
          'approach-speed',
          'low',
          'Approach speed deficit',
          `Approach speed is ${metrics.approachSpeedMps.toFixed(2)} m/s — below the ~3.0 m/s target for an aggressive run-up.`,
          'Short sprints into the penultimate step, rhythmic run-up drills, and approach jumps with measured speed.',
          62,
        ),
      ),
    );
  }

  // 6. Arm swing
  if (metrics.abalakov !== undefined && metrics.cmj !== undefined) {
    const contrib = metrics.abalakov - metrics.cmj;
    if (contrib < 8) {
      results.push(
        S(
          5,
          D(
            'arm-swing',
            'medium',
            'Arm-swing deficit',
            `Arm swing adds only ${contrib.toFixed(1)} cm (Abalakov ${cm(metrics.abalakov)} vs CMJ ${cm(metrics.cmj)}) — below the expected 15–20 cm.`,
            'Bow-and-arrow arm-swing drills, med-ball overhead throws, band pullovers, and timing cues.',
            64,
          ),
        ),
      );
    }
  }

  // 7/8. Loaded FV
  if (metrics.loadedFv) {
    const fv = metrics.loadedFv;
    if (fv.slope > -0.8 || (fv.f0 > 0 && fv.f0 < 40)) {
      results.push(
        S(
          6,
          D(
            'force',
            'medium',
            'Force deficit (loaded profile)',
            `The loaded-jump force–velocity slope is shallow (${fv.slope.toFixed(2)} cm/kg) with a low F0 (~${fv.f0.toFixed(0)} kg) — force expression against load is limited.`,
            'Strength block, heavy triples, isometric pushes, and loaded jumps at 20–40% body mass.',
            66,
          ),
        ),
      );
    } else if (fv.intercept < 35 && fv.f0 > 60) {
      results.push(
        S(
          6,
          D(
            'velocity',
            'medium',
            'Velocity deficit (loaded profile)',
            `Unloaded jump height is low (${fv.intercept.toFixed(1)} cm) but loaded performance is relatively good — unloaded speed and elastic power need work.`,
            'Unloaded jumps, sprint-float, low-load high-velocity throws, and approach jumps.',
            66,
          ),
        ),
      );
    }
  }

  // 9. Conditioning / fatigue
  if (metrics.repeatedHopDropoffPct !== undefined && metrics.repeatedHopDropoffPct > 15) {
    results.push(
      S(
        7,
        D(
          'conditioning',
          'medium',
          'Conditioning / fatigue-resistance deficit',
          `Repeated-hop RSI drops off ${pc(metrics.repeatedHopDropoffPct)} across contacts — late-jump power endurance is limiting.`,
          'Repeated-hop circuits, tempo runs, submaximal jump circuits, and conditioning finishers.',
          60,
        ),
      ),
    );
  }

  results.sort((a, b) => a.priority - b.priority || severityRank(b) - severityRank(a));

  if (results.length === 0) {
    const none = D(
      'none',
      'low',
      'No clear deficit',
      'All measured metrics sit within their reference bands. Maintain and progress.',
      'An undulating power block with sport-specific jump practice.',
      55,
    );
    return { primary: none, secondary: [], all: [{ deficit: none, priority: 99 }] };
  }

  return {
    primary: results[0].deficit,
    secondary: results.slice(1, 3).map((r) => r.deficit),
    all: results,
  };
}

const severityRank = (r: DeficitRuleResult): number =>
  r.deficit.severity === 'high' ? 3 : r.deficit.severity === 'medium' ? 2 : 1;

/** Position reference band (cm) for a basketball position's standing vertical. */
export function positionNormCm(athlete: AthleteProfile | null | undefined): number | undefined {
  if (!athlete) return undefined;
  if (athlete.sport === 'basketball' && athlete.position) {
    const band = BASKETBALL_STANDING_IN[athlete.position.toUpperCase()];
    if (band) return inchesToCm(band.avg);
  }
  return undefined;
}

/** Build DeficitMetrics from stored sessions + athlete. */
export function collectDeficitMetrics(
  sessions: JumpSession[],
  athlete: AthleteProfile | null | undefined,
): DeficitMetrics {
  const m: DeficitMetrics = {};
  const byTest = (id: JumpSession['testId']) =>
    sessions.filter((s) => s.testId === id).sort((a, b) => b.date.localeCompare(a.date))[0];

  const cmj = byTest('cmj');
  const sj = byTest('sj');
  const abalakov = byTest('abalakov');
  const dj = byTest('dj');
  const sl = byTest('single-leg');
  const app = byTest('approach');
  const loaded = byTest('loaded');
  const hops = byTest('repeated-hops');

  if (cmj) m.cmj = cmj.metrics[MetricKeys.jumpHeightCm];
  if (sj) m.sj = sj.metrics[MetricKeys.jumpHeightCm];
  if (abalakov) m.abalakov = abalakov.metrics[MetricKeys.jumpHeightCm];
  if (dj) {
    m.djRsi = dj.metrics[MetricKeys.rsi];
    m.djContactTimeMs = dj.metrics[MetricKeys.contactTimeMs];
  }
  if (sl) {
    m.left = sl.metrics[MetricKeys.leftCm];
    m.right = sl.metrics[MetricKeys.rightCm];
    m.asymmetryPct = sl.metrics[MetricKeys.asymmetryPct];
  }
  if (app) {
    m.approach = app.metrics[MetricKeys.jumpHeightCm];
    m.approachSpeedMps = app.metrics[MetricKeys.approachSpeedMps];
  }
  if (loaded) {
    const slope = loaded.metrics[MetricKeys.fvSlope];
    const f0 = loaded.metrics[MetricKeys.fvF0];
    const pmax = loaded.metrics[MetricKeys.fvPmax];
    if (slope !== undefined && f0 !== undefined) {
      m.loadedFv = {
        slope,
        f0,
        intercept: loaded.metrics[MetricKeys.jumpHeightCm] ?? 0,
        pmaxEstimate: pmax ?? 0,
        pointCount: 2,
      };
    }
  }
  if (hops) m.repeatedHopDropoffPct = hops.metrics[MetricKeys.dropoffPct];

  m.positionNormCm = positionNormCm(athlete);
  return m;
}
