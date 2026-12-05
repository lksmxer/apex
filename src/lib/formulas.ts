// Sports-science formulas. SI units internally; display helpers in cm / inches.
// Flight-time height is an estimate (h = g·t²/8) and is not lab-grade.

export const G = 9.81;

/** Flight time (seconds) → jump height (meters). h = g * t^2 / 8 */
export const jumpHeightFromFlightTime = (t: number, g = G): number => (g * t * t) / 8;

/** Flight time (ms) → jump height (cm). */
export const jumpHeightCmFromFlightTimeMs = (tMs: number, g = G): number =>
  metersToCm(jumpHeightFromFlightTime(tMs / 1000, g));

export const metersToCm = (m: number): number => m * 100;
export const cmToMeters = (cm: number): number => cm / 100;
export const cmToInches = (cm: number): number => cm / 2.54;
export const inchesToCm = (inch: number): number => inch * 2.54;

/** Reactive Strength Index: jump height (m) / ground contact time (s). */
export const reactiveStrengthIndex = (jhMeters: number, contactTimeSeconds: number): number =>
  contactTimeSeconds > 0 ? jhMeters / contactTimeSeconds : 0;

/** RSI modified (CMJ): jump height (m) / time to takeoff (s). */
export const rsiMod = (jhMeters: number, timeToTakeoffSeconds: number): number =>
  timeToTakeoffSeconds > 0 ? jhMeters / timeToTakeoffSeconds : 0;

/** Stretch-shortening-cycle efficiency (%). */
export const sscEfficiency = (cmj: number, sj: number): number =>
  sj > 0 ? ((cmj - sj) / sj) * 100 : 0;

/** CMJ − SJ difference (cm). */
export const sscDifference = (cmj: number, sj: number): number => cmj - sj;

/** Bilateral deficit index (%). Negative = deficit; positive = facilitation. */
export const bilateralDeficitIndex = (left: number, right: number, bilateral: number): number =>
  bilateral > 0 ? (1 - (left + right) / bilateral) * 100 : 0;

/** Asymmetry (%). */
export const asymmetry = (left: number, right: number): number => {
  const max = Math.max(left, right);
  return max > 0 ? (Math.abs(left - right) / max) * 100 : 0;
};

/** Estimated peak power, Sayers et al. (W). */
export const peakPowerSayers = (jhCm: number, bodyMassKg: number): number =>
  60.7 * jhCm + 45.3 * bodyMassKg - 2055;

/** Epley estimated one-rep max. */
export const e1RM = (weight: number, reps: number): number => weight * (1 + reps / 30);

export interface FVPoint {
  loadKg: number;
  heightCm: number;
}

export interface FVProfile {
  slope: number; // cm per kg (negative)
  intercept: number; // jump height at load 0 (cm) — v0 proxy
  f0: number; // load at which jump height reaches 0 (kg)
  pmaxEstimate: number; // arbitrary estimate, NOT force-plate data
  pointCount: number;
}

/** Loaded-jump force–velocity simplification: linear regression of height vs added load. */
export const fitLoadedJumpFV = (points: FVPoint[]): FVProfile | null => {
  const valid = points.filter(
    (p) => Number.isFinite(p.loadKg) && Number.isFinite(p.heightCm) && p.heightCm > 0,
  );
  if (valid.length < 2) return null;
  const n = valid.length;
  let sx = 0;
  let sy = 0;
  let sxy = 0;
  let sxx = 0;
  for (const p of valid) {
    sx += p.loadKg;
    sy += p.heightCm;
    sxy += p.loadKg * p.heightCm;
    sxx += p.loadKg * p.loadKg;
  }
  const denom = n * sxx - sx * sx;
  if (Math.abs(denom) < 1e-9) return null;
  const slope = (n * sxy - sx * sy) / denom;
  const intercept = (sy - slope * sx) / n;
  const f0 = slope !== 0 ? -intercept / slope : 0;
  const pmaxEstimate = f0 > 0 && intercept > 0 ? (f0 * intercept) / 4 : 0;
  return { slope, intercept, f0, pmaxEstimate, pointCount: n };
};

// ---------- formatting helpers ----------

export const roundTo = (n: number, decimals = 1): number => {
  const f = Math.pow(10, decimals);
  return Math.round(n * f) / f;
};

export const formatCm = (cm: number, decimals = 1): string => `${cm.toFixed(decimals)} cm`;

export const formatInches = (inch: number, decimals = 1): string => `${inch.toFixed(decimals)} in`;

export const formatRsi = (rsi: number): string => rsi.toFixed(2);

export const formatPct = (p: number): string => `${Math.round(p)}%`;

export const formatSignedCm = (cm: number, decimals = 1): string =>
  `${cm >= 0 ? '+' : ''}${cm.toFixed(decimals)} cm`;
