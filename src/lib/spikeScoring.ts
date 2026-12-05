// Spike / arm-swing lab: contact height, arm-swing recommendation, technique score, drills.

export type ArmSwingStyle = 'bow-and-arrow' | 'straight-high' | 'hybrid' | 'not-sure';

export type SpikePosition = 'outside' | 'opposite' | 'middle' | 'setter' | 'other';

export interface SpikeInput {
  handedness?: 'left' | 'right';
  position: SpikePosition;
  heightCm?: number;
  standingReachCm?: number;
  approachSteps?: 3 | 4;
  approachSpeedMps?: number;
  jumpHeightCm?: number;
  cmjCm?: number;
  abalakovCm?: number;
  armSwingStyle: ArmSwingStyle;
  overheadMobility?: number; // 1–5
  behindBackMobility?: number; // 1–5
}

export interface TechniqueDimension {
  key: string;
  label: string;
  max: number;
  score: number;
  hint: string;
}

export interface SpikeResult {
  contactHeightCm?: number;
  approachAdvantageCm?: number;
  armSwingContributionCm?: number;
  recommendedStyle: ArmSwingStyle;
  styleReason: string;
  techniqueScore: number;
  dimensions: TechniqueDimension[];
  drills: string[];
  cues: string[];
}

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));

export const TECHNIQUE_DIMENSIONS: { key: string; label: string; max: number; hint: string }[] = [
  { key: 'rhythm', label: 'Approach rhythm', max: 20, hint: 'Even, accelerating run-up into the plant.' },
  { key: 'penultimate', label: 'Penultimate step loading', max: 20, hint: 'Long, low, braking step that loads the plant.' },
  { key: 'arm-sequence', label: 'Arm-swing sequence', max: 25, hint: 'Arms down at plant, punch up through contact.' },
  { key: 'contact', label: 'Contact point / high elbow', max: 15, hint: 'Reach high and contact at the highest point.' },
  { key: 'rotation', label: 'Trunk & shoulder rotation', max: 10, hint: 'Rotate through the trunk and shoulder.' },
  { key: 'landing', label: 'Landing balance & control', max: 10, hint: 'Land balanced on two feet, absorb quietly.' },
];

export function defaultTechniqueDimensions(input: SpikeInput): TechniqueDimension[] {
  const speed = input.approachSpeedMps;
  const overhead = input.overheadMobility ?? 3;
  const behind = input.behindBackMobility ?? 3;
  const jh = input.jumpHeightCm ?? 35;

  const rhythm = clamp(Math.round(14 + (speed && speed >= 3 ? 3 : speed ? -3 : 0) + (input.approachSteps === 4 ? 1 : 0)), 0, 20);
  const penultimate = clamp(Math.round(12 + (speed && speed >= 3.2 ? 4 : 0) + (input.position === 'middle' ? 2 : 0)), 0, 20);
  const armSequence = clamp(
    Math.round(
      15 +
        (input.armSwingStyle === 'not-sure' ? -5 : 0) +
        (input.armSwingStyle === 'straight-high' ? 2 : 0) +
        (input.armSwingStyle === 'bow-and-arrow' && overhead >= 4 ? 3 : 0),
    ),
    0,
    25,
  );
  const contact = clamp(Math.round(9 + (jh >= 45 ? 2 : 0) + (overhead >= 4 ? 1 : 0)), 0, 15);
  const rotation = clamp(Math.round(6 + (behind >= 4 ? 1 : 0)), 0, 10);
  const landing = clamp(7, 0, 10);

  return TECHNIQUE_DIMENSIONS.map((d) => {
    const score =
      d.key === 'rhythm'
        ? rhythm
        : d.key === 'penultimate'
          ? penultimate
          : d.key === 'arm-sequence'
            ? armSequence
            : d.key === 'contact'
              ? contact
              : d.key === 'rotation'
                ? rotation
                : landing;
    return { ...d, score };
  });
}

export function recommendStyle(input: SpikeInput): { style: ArmSwingStyle; reason: string } {
  const overhead = input.overheadMobility;
  const behind = input.behindBackMobility;
  const speed = input.approachSpeedMps;
  const jh = input.jumpHeightCm;

  const scores: Record<ArmSwingStyle, number> = {
    'bow-and-arrow': 0,
    'straight-high': 0,
    hybrid: 0,
    'not-sure': 0,
  };

  if (overhead !== undefined && behind !== undefined) {
    if (overhead >= 4 && behind >= 4) scores['bow-and-arrow'] += 3;
    if (overhead <= 2) {
      scores['straight-high'] += 2;
      scores.hybrid += 2;
    }
  }
  if (speed !== undefined && speed >= 3) scores['bow-and-arrow'] += 2;
  if (jh !== undefined) {
    if (jh < 35) scores['straight-high'] += 3;
    if (jh >= 45) scores['bow-and-arrow'] += 2;
  }
  if (input.position === 'middle') scores.hybrid += 3;
  if (input.position === 'setter') scores['straight-high'] += 1;

  const ranked = (Object.keys(scores) as ArmSwingStyle[])
    .filter((s) => s !== 'not-sure')
    .sort((a, b) => scores[b] - scores[a]);

  const style = ranked[0];

  const reasons: Record<ArmSwingStyle, string> = {
    'bow-and-arrow': 'Good shoulder mobility and arm momentum suit a full bow-and-arrow swing; it maximizes stretch and converts power into contact height.',
    'straight-high': 'A simpler straight-high swing suits your profile: it reduces impingement risk, is easier to time, and reaches high without a deep wind-up.',
    hybrid: 'A compact hybrid swing fits your profile: faster arm action with less wind-up, ideal for quick attacks and limited overhead mobility.',
    'not-sure': 'Consider a straight-high swing first — the simplest timing and easiest to learn before progressing.',
  };

  return { style, reason: reasons[style] };
}

export function scoreSpike(input: SpikeInput): SpikeResult {
  const contactHeight =
    input.standingReachCm !== undefined && input.jumpHeightCm !== undefined
      ? input.standingReachCm + input.jumpHeightCm
      : undefined;
  const approachAdvantage =
    input.jumpHeightCm !== undefined && input.cmjCm !== undefined
      ? input.jumpHeightCm - input.cmjCm
      : undefined;
  const armSwingContribution =
    input.abalakovCm !== undefined && input.cmjCm !== undefined
      ? input.abalakovCm - input.cmjCm
      : undefined;

  const { style, reason } = recommendStyle(input);
  const dimensions = defaultTechniqueDimensions(input);
  const techniqueScore = dimensions.reduce((sum, d) => sum + d.score, 0);

  const sorted = [...dimensions].sort((a, b) => a.score / a.max - b.score / b.max);
  const weakest = [sorted[0], sorted[1]];

  const drills: Record<string, string[]> = {
    rhythm: ['4-step approach with a clap on each plant', 'Run-up tempo ladders, accelerate into the last two steps'],
    penultimate: ['Penultimate-step braking drill (long and low)', 'Approach jumps focused on loading the penultimate step'],
    'arm-sequence': ['Bow-and-arrow arm-swing drill', 'Wall spike with arms-down-at-plant cue'],
    contact: ['Reach-high wall spikes', 'Contact at the highest point with a high-elbow cue'],
    rotation: ['Med-ball rotational throw', 'Trunk-rotation spike against a wall'],
    landing: ['Landing-balance holds (stick on two feet)', 'Depth-drop landings with quiet absorption'],
  };

  const cues = [
    'Arms down at plant, then punch up',
    'Reach high, snap through',
    'Penultimate long and low',
    'Contact at the highest point',
  ];

  return {
    contactHeightCm: contactHeight,
    approachAdvantageCm: approachAdvantage,
    armSwingContributionCm: armSwingContribution,
    recommendedStyle: style,
    styleReason: reason,
    techniqueScore,
    dimensions,
    drills: weakest.flatMap((d) => drills[d.key] ?? []),
    cues,
  };
}

export const ARM_SWING_LABELS: Record<ArmSwingStyle, string> = {
  'bow-and-arrow': 'Bow-and-arrow',
  'straight-high': 'Straight-high',
  hybrid: 'Hybrid',
  'not-sure': 'Not sure',
};
