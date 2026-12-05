// Reference bands from published combine/benchmark data.
// These are coaching context, not pass/fail and not a medical diagnosis.

export interface RangeBand {
  min?: number;
  max?: number;
  avg?: number;
  label: string;
}

// ---------- Basketball (NBA combine-style vertical, inches) ----------

export interface BballVertical {
  min: number;
  max: number;
  avg: number;
}

export const BASKETBALL_STANDING_IN: Record<string, BballVertical> = {
  PG: { min: 28, max: 33, avg: 31.4 },
  SG: { min: 27, max: 33, avg: 30.8 },
  SF: { min: 28, max: 34, avg: 30.9 },
  PF: { min: 27, max: 33, avg: 30.9 },
  C: { min: 26, max: 32, avg: 29.8 },
};

export const BASKETBALL_MAX_IN: Record<string, BballVertical> = {
  PG: { min: 35, max: 40, avg: 37.6 },
  SG: { min: 34, max: 39, avg: 36.5 },
  SF: { min: 35, max: 41, avg: 38.8 },
  PF: { min: 33, max: 39, avg: 36.3 },
  C: { min: 32, max: 38, avg: 34.5 },
};

export const POSITION_LIST = ['PG', 'SG', 'SF', 'PF', 'C'] as const;

// ---------- Volleyball (approach reach, meters) ----------

export interface VballLevel {
  level: string;
  menReach: { min: number; max: number };
  womenReach: { min: number; max: number };
  approachAdvantageCm: { min: number; max: number };
}

export const VOLLEYBALL_LEVELS: VballLevel[] = [
  {
    level: 'Elite',
    menReach: { min: 3.0, max: 3.25 },
    womenReach: { min: 2.6, max: 2.8 },
    approachAdvantageCm: { min: 15, max: 25 },
  },
  {
    level: 'Collegiate / club',
    menReach: { min: 2.85, max: 3.05 },
    womenReach: { min: 2.45, max: 2.65 },
    approachAdvantageCm: { min: 10, max: 20 },
  },
  {
    level: 'Developing',
    menReach: { min: 2.7, max: 2.9 },
    womenReach: { min: 2.3, max: 2.5 },
    approachAdvantageCm: { min: 5, max: 15 },
  },
];

// ---------- RSI bands (m/s) ----------

export interface RsiBand {
  min?: number;
  max?: number;
  label: string;
}

export const RSI_BANDS: RsiBand[] = [
  { max: 1.0, label: 'Low reactive strength' },
  { min: 1.0, max: 1.5, label: 'Developing' },
  { min: 1.5, max: 2.0, label: 'Good' },
  { min: 2.0, max: 2.5, label: 'Very good' },
  { min: 2.5, label: 'Excellent' },
];

export const rsiBand = (rsi: number): string => {
  for (const b of RSI_BANDS) {
    if (b.min === undefined && rsi < (b.max ?? 0)) return b.label;
    if (b.max === undefined && rsi >= (b.min ?? 0)) return b.label;
    if (b.min !== undefined && b.max !== undefined && rsi >= b.min && rsi < b.max) return b.label;
  }
  return '—';
};

// ---------- Asymmetry bands (%) ----------

export interface AsymmetryBand {
  min?: number;
  max?: number;
  label: string;
  hint: string;
}

export const ASYMMETRY_BANDS: AsymmetryBand[] = [
  { max: 10, label: 'Normal', hint: 'Within typical side-to-side variation.' },
  { min: 10, max: 15, label: 'Monitor', hint: 'Worth tracking; consider unilateral work.' },
  { min: 15, label: 'Flag', hint: 'Flag for unilateral work and screening.' },
];

export const asymmetryBand = (pct: number): AsymmetryBand => {
  for (const b of ASYMMETRY_BANDS) {
    if (b.min === undefined && pct < (b.max ?? 0)) return b;
    if (b.max === undefined && pct >= (b.min ?? 0)) return b;
    if (b.min !== undefined && b.max !== undefined && pct >= b.min && pct < b.max) return b;
  }
  return ASYMMETRY_BANDS[0];
};

export const REFERENCE_DISCLAIMER =
  'Reference bands from published combine and benchmark data — for training guidance, not a medical assessment.';
