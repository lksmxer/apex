// Spike Lab: turns your jump numbers and a plain technique checklist into a spike touch height,
// an arm-swing recommendation and the next few things to fix.

export type ArmSwingStyle = 'bow-and-arrow' | 'straight-high' | 'hybrid' | 'not-sure';

export type SpikePosition = 'outside' | 'opposite' | 'middle' | 'setter' | 'other';

export type CheckAnswer = 'yes' | 'partly' | 'no';

export type MobilityLevel = 'easy' | 'tight' | 'limited';

export interface SpikeInput {
  handedness?: 'left' | 'right';
  position: SpikePosition;
  heightCm?: number;
  standingReachCm?: number;
  approachSteps?: 3 | 4;
  approachSpeedMps?: number;
  /** Approach jump (feet off the floor on a spike approach), cm. */
  jumpHeightCm?: number;
  cmjCm?: number;
  abalakovCm?: number;
  armSwingStyle: ArmSwingStyle;
  /** 1–5, from MOBILITY_VALUE. */
  overheadMobility?: number;
  behindBackMobility?: number;
}

export interface TechniqueCheck {
  id: string;
  text: string;
}

export interface TechniqueDimension {
  key: string;
  label: string;
  /** Short name for the fix list. */
  short: string;
  max: number;
  checks: TechniqueCheck[];
  drill: string;
  cue: string;
}

/** The six technique areas, in the order they happen in a spike. Two observable checks each. */
export const TECHNIQUE_DIMENSIONS: TechniqueDimension[] = [
  {
    key: 'rhythm',
    label: 'Approach rhythm',
    short: 'Run-up tempo',
    max: 20,
    checks: [
      { id: 'rhythm-accelerate', text: 'My last two steps are faster than my first two.' },
      { id: 'rhythm-consistent', text: 'I take off from the same spot every time.' },
    ],
    drill: 'Run-up ladder: four approaches at 70, 80, 90 and 100% speed; clap on the last two steps.',
    cue: 'Fast feet on the last two steps.',
  },
  {
    key: 'penultimate',
    label: 'Penultimate step',
    short: 'Braking step',
    max: 20,
    checks: [
      { id: 'penultimate-long', text: 'My second-to-last step is long and low, like a brake.' },
      { id: 'penultimate-close', text: 'My feet are close together when I leave the floor.' },
    ],
    drill: 'Penultimate-step drill: walk in, then hit one long, low braking step and stop balanced.',
    cue: 'Long and low on the second-to-last step.',
  },
  {
    key: 'arm-sequence',
    label: 'Arm swing',
    short: 'Arm swing',
    max: 24,
    checks: [
      { id: 'arm-back', text: 'My hitting arm swings back and down during the plant.' },
      { id: 'arm-punch', text: 'My arms punch up fast as I leave the floor.' },
    ],
    drill: 'Wall arm swings: 3 × 8, arms down at the plant, then punch up as high as possible.',
    cue: 'Arms down, then punch up.',
  },
  {
    key: 'contact',
    label: 'Contact point',
    short: 'High contact',
    max: 16,
    checks: [
      { id: 'contact-high', text: 'I hit the ball at the highest point I can reach, arm almost straight.' },
      { id: 'contact-elbow', text: 'My hitting elbow stays above my shoulder at contact.' },
    ],
    drill: 'Reach-high wall spikes: 3 × 8, touch the wall at your highest point and snap through.',
    cue: 'Reach high, high elbow.',
  },
  {
    key: 'rotation',
    label: 'Trunk rotation',
    short: 'Shoulder turn',
    max: 10,
    checks: [
      { id: 'rotation-shoulder', text: 'My hitting shoulder turns back, then rotates through the hit.' },
      { id: 'rotation-hips', text: 'My hips turn to face the net as I land.' },
    ],
    drill: 'Med-ball rotational throws: 2 × 8 each side, turn the shoulder first, then the hips.',
    cue: 'Turn the shoulder, then the trunk.',
  },
  {
    key: 'landing',
    label: 'Landing balance',
    short: 'Stick the landing',
    max: 10,
    checks: [
      { id: 'landing-two-feet', text: 'I land on both feet and stay balanced.' },
      { id: 'landing-stick', text: 'I stick the landing without stumbling.' },
    ],
    drill: 'Stick-the-landing holds: 3 × 5 spike jumps, freeze on landing for 2 seconds.',
    cue: 'Land quiet, stick it.',
  },
];

export const TOTAL_CHECKS = TECHNIQUE_DIMENSIONS.reduce((n, d) => n + d.checks.length, 0);

export const ARM_SWING_LABELS: Record<ArmSwingStyle, string> = {
  'bow-and-arrow': 'Bow and arrow',
  'straight-high': 'Straight high',
  hybrid: 'Hybrid',
  'not-sure': 'Not sure',
};

export const ARM_SWING_INFO: Record<ArmSwingStyle, { summary: string; how: string }> = {
  'bow-and-arrow': {
    summary: 'Big wind-up, most height',
    how: 'Your hitting arm draws back behind you like pulling a bow while your off arm points at the ball, then both swing up fast.',
  },
  'straight-high': {
    summary: 'Simple and quick',
    how: 'Your hitting arm goes straight up from the shoulder with almost no backswing. Easy to time, gentle on tight shoulders.',
  },
  hybrid: {
    summary: 'Compact and fast',
    how: 'A small backswing with a fast arm swing — quick to the ball, made for quick attacks and the middle.',
  },
  'not-sure': {
    summary: 'Not sure yet',
    how: 'Pick whichever looks closest today. The recommendation below tells you where to start.',
  },
};

export const MOBILITY_VALUE: Record<MobilityLevel, number> = { easy: 5, tight: 3, limited: 1 };

export const MOBILITY_LABELS: Record<MobilityLevel, string> = { easy: 'Easy', tight: 'Tight', limited: 'Very limited' };

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));

export interface DimensionScore {
  key: string;
  label: string;
  short: string;
  max: number;
  score: number;
  answered: number;
  checks: number;
}

export interface TechniqueGap {
  key: string;
  short: string;
  lost: number;
  /** Checks not answered "yes" (or not yet answered). */
  missing: string[];
  drill: string;
  cue: string;
}

export interface TechniqueResult {
  score: number;
  max: number;
  answered: number;
  total: number;
  dimensions: DimensionScore[];
  /** Weakest areas first: only dimensions that are not fully ticked "yes". */
  gaps: TechniqueGap[];
}

const ANSWER_VALUE: Record<CheckAnswer, number> = { yes: 1, partly: 0.5, no: 0 };

/** Turn the checklist answers into a 0–100 technique score and a ranked fix list. */
export function scoreTechnique(answers: Record<string, CheckAnswer | undefined>): TechniqueResult {
  const dimensions: DimensionScore[] = [];
  const gaps: TechniqueGap[] = [];
  let score = 0;
  let answered = 0;

  for (const dim of TECHNIQUE_DIMENSIONS) {
    const values = dim.checks.map((c) => {
      const a = answers[c.id];
      if (a) answered++;
      return a ? ANSWER_VALUE[a] : 0;
    });
    const got = Math.round(dim.max * (values.reduce((s, v) => s + v, 0) / dim.checks.length));
    score += got;
    dimensions.push({
      key: dim.key,
      label: dim.label,
      short: dim.short,
      max: dim.max,
      score: got,
      answered: dim.checks.filter((c) => !!answers[c.id]).length,
      checks: dim.checks.length,
    });
    const missing = dim.checks.filter((c) => answers[c.id] !== 'yes').map((c) => c.text);
    if (missing.length) {
      gaps.push({
        key: dim.key,
        short: dim.short,
        lost: dim.max - got,
        missing,
        drill: dim.drill,
        cue: dim.cue,
      });
    }
  }

  gaps.sort((a, b) => {
    const fa = a.lost / (TECHNIQUE_DIMENSIONS.find((d) => d.key === a.key)?.max ?? 1);
    const fb = b.lost / (TECHNIQUE_DIMENSIONS.find((d) => d.key === b.key)?.max ?? 1);
    return fb - fa || b.lost - a.lost;
  });

  return { score, max: 100, answered, total: TOTAL_CHECKS, dimensions, gaps };
}

export interface SpikeNumbers {
  contactHeightCm?: number;
  approachAdvantageCm?: number;
  armSwingContributionCm?: number;
}

/** The three headline numbers: spike touch height, what the approach adds, what the arms add. */
export function spikeNumbers(input: Pick<SpikeInput, 'standingReachCm' | 'jumpHeightCm' | 'cmjCm' | 'abalakovCm'>): SpikeNumbers {
  const contactHeightCm =
    input.standingReachCm !== undefined && input.jumpHeightCm !== undefined
      ? input.standingReachCm + input.jumpHeightCm
      : undefined;
  const approachAdvantageCm =
    input.jumpHeightCm !== undefined && input.cmjCm !== undefined ? input.jumpHeightCm - input.cmjCm : undefined;
  const armSwingContributionCm =
    input.abalakovCm !== undefined && input.cmjCm !== undefined ? input.abalakovCm - input.cmjCm : undefined;
  return { contactHeightCm, approachAdvantageCm, armSwingContributionCm };
}

/** Recommended arm swing from position, jump height and shoulder mobility, in plain words. */
export function recommendStyle(input: SpikeInput): { style: ArmSwingStyle; reason: string; fallback: boolean } {
  const overhead = input.overheadMobility;
  const behind = input.behindBackMobility;
  const speed = input.approachSpeedMps;
  const jh = input.jumpHeightCm;

  const scores: Record<Exclude<ArmSwingStyle, 'not-sure'>, number> = {
    'bow-and-arrow': 0,
    'straight-high': 0,
    hybrid: 0,
  };

  if (overhead !== undefined && behind !== undefined) {
    if (overhead >= 4 && behind >= 4) scores['bow-and-arrow'] += 3;
    if (overhead <= 2) {
      scores['straight-high'] += 3;
      scores.hybrid += 2;
    }
  }
  if (speed !== undefined && speed >= 3) scores['bow-and-arrow'] += 2;
  if (jh !== undefined) {
    if (jh < 35) scores['straight-high'] += 4;
    if (jh >= 45) scores['bow-and-arrow'] += 2;
  }
  if (input.position === 'middle') scores.hybrid += 4;
  if (input.position === 'setter') scores['straight-high'] += 1;

  const ranked = (Object.keys(scores) as Exclude<ArmSwingStyle, 'not-sure'>[]).sort((a, b) => scores[b] - scores[a]);
  const topScore = scores[ranked[0]];
  if (topScore === 0) {
    return {
      style: 'straight-high',
      fallback: true,
      reason: 'Not enough to go on yet — straight high is the simplest place to start: easy to time and gentle on the shoulder.',
    };
  }

  const style = ranked[0];
  const reasons: Record<Exclude<ArmSwingStyle, 'not-sure'>, string> = {
    'bow-and-arrow':
      'Your shoulders move well and your jump is strong, so a full bow-and-arrow wind-up can turn that into extra contact height.',
    'straight-high':
      'A straight-high swing suits you today: less wind-up, easier timing, and it still reaches high with the jump you have.',
    hybrid: 'A compact hybrid swing fits your spot: quick to the ball with less wind-up than a bow and arrow.',
  };
  return { style, reason: reasons[style], fallback: false };
}

/** Kept for callers that want the raw clamped mobility scale. */
export function mobilityFrom(level: MobilityLevel | undefined): number | undefined {
  return level ? clamp(MOBILITY_VALUE[level], 1, 5) : undefined;
}
