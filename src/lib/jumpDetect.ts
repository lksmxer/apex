// Automatic jump detection from video, fully in the browser (no upload, no ML dependency).
//
// How it works:
// 1. Frames are captured by playing the clip muted at up to 4x with requestVideoFrameCallback — no
//    per-frame seeking — so a 20 s clip scans in a few seconds. Each captured frame keeps its real
//    media timestamp (handles 29.97 fps, 60 fps and dropped frames alike). If playback is not
//    possible, it falls back to stepping through the file seek by seek.
// 2. A small quiet window of the clip (the athlete standing between movements) becomes the rest
//    template. A torso patch of that template is tracked vertically in every frame by 1-D
//    normalised cross-correlation over the patch — the shift with the best match is how far the
//    whole body has risen since rest. This ignores the background and survives a busy gym.
// 3. The shift series is median-filtered (5 frames, bridging pose-change dropouts) and runs above a
//    small lift threshold are flights. Their timestamps give takeoff/landing → flight time →
//    jump height (h = g·t²/8).
//
// Limits: a steady camera, the whole body (feet included) in frame. Hand-held panning/zooming or a
// moving camera will confuse it — manual frame marking stays available.
// shortcut: torso-patch template match, no pose model; upgrade to a pose-landmark model if clips need to work handheld.

import { jumpHeightCmFromFlightTimeMs } from './formulas';

export interface DetectedFlight {
  /** Last frame with the feet on the floor (at the chosen fps). */
  takeoffFrame: number;
  /** First frame back on the floor (at the chosen fps). */
  landingFrame: number;
  flightFrames: number;
  flightMs: number;
  heightCm: number;
  /** Highest body lift above the rest pose, in analysis pixels (rows of the 128-wide scan). */
  peakLiftPx: number;
}

export interface VideoAnalysis {
  fps: number;
  frames: number;
  flights: DetectedFlight[];
  /** Standing body height in analysis pixels, null if unknown. */
  bodyPx: number | null;
  /** Pixels per centimetre from the athlete's height, null when no height is known. */
  pxPerCm: number | null;
}

interface Sample {
  /** Media time in seconds. */
  t: number;
  gray: Uint8Array;
}

/** 3-point median filter: removes one-frame spikes without flattening real peaks. */
export function medianFilter(values: number[], k = 3): number[] {
  const half = Math.floor(k / 2);
  const out = new Array<number>(values.length);
  for (let i = 0; i < values.length; i++) {
    const win: number[] = [];
    for (let j = Math.max(0, i - half); j <= Math.min(values.length - 1, i + half); j++) win.push(values[j]);
    win.sort((a, b) => a - b);
    out[i] = win[win.length >> 1];
  }
  return out;
}

/**
 * Airborne runs in a lift series with timestamps. Runs whose flight time implies less than 4 cm
 * of height are dropped. `bridge` is the number of low frames inside a flight that are treated
 * as pose-change dropouts (1 = a single frame).
 */
export function flightsFromSeries(
  lift: number[],
  timesMs: number[],
  fps: number,
  minLiftPx: number,
  bridge = 1,
): DetectedFlight[] {
  const n = lift.length;
  if (n < 3 || fps <= 0 || timesMs.length !== n) return [];
  const air = lift.map((v) => v >= minLiftPx);
  // Bridge short dropouts inside a flight (A - - A).
  for (let i = 1; i < n; i++) {
    if (air[i]) continue;
    let j = i;
    while (j < n && !air[j]) j++;
    if (j - i <= bridge && j < n && i > 0 && air[i - 1] && air[j]) {
      for (let k = i; k < j; k++) air[k] = true;
    }
    i = j;
  }
  const flights: DetectedFlight[] = [];
  let i = 0;
  while (i < n) {
    if (!air[i]) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < n && air[j + 1]) j++;
    // True takeoff/landing sit between the first airborne sample and its grounded neighbour.
    const tTake = i > 0 ? (timesMs[i - 1] + timesMs[i]) / 2 : timesMs[i];
    const tLand = j + 1 < n ? (timesMs[j] + timesMs[j + 1]) / 2 : timesMs[j];
    const flightMs = Math.max(0, tLand - tTake);
    const flightFrames = Math.max(1, Math.round((flightMs / 1000) * fps));
    // Quantise to the marker frames the app saves (live result = (landing - takeoff) / fps),
    // so the chip, the live number and the stored session always agree.
    const frameMs = (flightFrames / fps) * 1000;
    const heightCm = jumpHeightCmFromFlightTimeMs(frameMs);
    // A real vertical jump stays airborne under about 1.2 s (~140 cm); longer lifts are camera moves,
    // zooms or someone walking, not a jump.
    const plausible = flightMs <= 1250 && heightCm <= 150;
    if (flightFrames >= 2 && heightCm >= 4 && plausible) {
      let peak = 0;
      for (let k = i; k <= j; k++) peak = Math.max(peak, lift[k]);
      const takeoffFrame = Math.max(0, Math.floor((tTake / 1000) * fps));
      flights.push({
        takeoffFrame,
        landingFrame: takeoffFrame + flightFrames,
        flightFrames,
        flightMs: frameMs,
        heightCm,
        peakLiftPx: peak,
      });
    }
    i = j + 1;
  }
  return flights;
}

/**
 * Airborne runs in a uniformly sampled lift series (one sample per frame at `fps`).
 * A single frame below the threshold inside a flight is bridged; runs whose flight time implies
 * less than 4 cm of height are noise and dropped.
 */
export function findFlightsFromLift(lift: number[], fps: number, minLiftPx: number): DetectedFlight[] {
  const timesMs = lift.map((_, i) => (i / fps) * 1000);
  return flightsFromSeries(lift, timesMs, fps, minLiftPx, 1);
}

function waitFor(video: HTMLVideoElement, event: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const ok = () => {
      cleanup();
      resolve();
    };
    const bad = () => {
      cleanup();
      reject(new Error('Could not read this video file.'));
    };
    const cleanup = () => {
      video.removeEventListener(event, ok);
      video.removeEventListener('error', bad);
    };
    video.addEventListener(event, ok);
    video.addEventListener('error', bad);
  });
}

async function seekTo(video: HTMLVideoElement, t: number): Promise<void> {
  if (Math.abs(video.currentTime - t) < 1e-4 && video.readyState >= 2) return;
  const done = waitFor(video, 'seeked');
  video.currentTime = t;
  await done;
}

function grabGray(ctx: CanvasRenderingContext2D, video: HTMLVideoElement, W: number, H: number): Uint8Array {
  ctx.drawImage(video, 0, 0, W, H);
  const data = ctx.getImageData(0, 0, W, H).data;
  const gray = new Uint8Array(W * H);
  for (let p = 0, q = 0; p < gray.length; p++, q += 4) {
    gray[p] = (data[q] * 299 + data[q + 1] * 587 + data[q + 2] * 114) / 1000;
  }
  return gray;
}

/** Fast path: play the video at up to 4x and record each presented frame with its media time. */
async function captureByPlaying(
  video: HTMLVideoElement,
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  onProgress?: (done: number, total: number) => void,
): Promise<Sample[] | null> {
  if (typeof video.requestVideoFrameCallback !== 'function') return null;
  const duration = video.duration;
  const samples: Sample[] = [];
  // Up to 3x: a 20 s clip scans in ~7–11 s while the browser still presents most frames in order.
  const rate = Math.min(3, Math.max(1, duration / 12));
  try {
    video.muted = true;
    video.playbackRate = rate;
    video.currentTime = 0;
  } catch {
    return null;
  }
  let handle = 0;
  const ok = await new Promise<boolean>((resolve) => {
    let finished = false;
    const finish = (v: boolean) => {
      if (finished) return;
      finished = true;
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('error', onError);
      try {
        video.pause();
      } catch {
        /* ignore */
      }
      resolve(v);
    };
    const onEnded = () => finish(samples.length >= 8);
    const onError = () => finish(false);
    const onFrame = (_now: number, meta: VideoFrameCallbackMetadata) => {
      if (finished) return;
      samples.push({ t: meta.mediaTime, gray: grabGray(ctx, video, W, H) });
      onProgress?.(Math.min(meta.mediaTime, duration), duration);
      if (video.ended || samples.length >= 2000) {
        finish(samples.length >= 8);
        return;
      }
      handle = video.requestVideoFrameCallback(onFrame);
    };
    video.addEventListener('ended', onEnded);
    video.addEventListener('error', onError);
    handle = video.requestVideoFrameCallback(onFrame);
    video.play().catch(() => finish(false));
  });
  if (video.cancelVideoFrameCallback) {
    try {
      video.cancelVideoFrameCallback(handle);
    } catch {
      /* ignore */
    }
  }
  try {
    video.playbackRate = 1;
  } catch {
    /* ignore */
  }
  return ok ? samples : null;
}

/** Slow fallback (no playback or no frame callbacks): seek frame by frame at the given fps. */
async function captureBySeeking(
  video: HTMLVideoElement,
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  fps: number,
  onProgress?: (done: number, total: number) => void,
): Promise<Sample[]> {
  const duration = video.duration;
  const total = Math.max(1, Math.round(duration * fps));
  const samples: Sample[] = [];
  for (let i = 0; i < total; i++) {
    const t = Math.min(i / fps, Math.max(0, duration - 0.001));
    await seekTo(video, t);
    samples.push({ t: i / fps, gray: grabGray(ctx, video, W, H) });
    onProgress?.(i + 1, total);
    if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0));
  }
  return samples;
}

/**
 * Scan a video file and find every jump in it. Runs only in the browser.
 * `onProgress` reports (media seconds, duration) — or (frames, total) in the seek fallback.
 */
export async function analyseJumpVideo(
  url: string,
  fps: number,
  _athleteHeightCm: number | undefined,
  onProgress?: (done: number, total: number) => void,
): Promise<VideoAnalysis> {
  const f = Number.isFinite(fps) && fps > 0 ? fps : 30;
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = url;

  try {
    await waitFor(video, 'loadeddata');
    let duration = video.duration;
    if (!Number.isFinite(duration)) {
      // Some WebM recordings report no length until the browser seeks to the end once.
      const done = waitFor(video, 'seeked');
      video.currentTime = 1e6;
      await done;
      duration = video.duration;
      video.currentTime = 0;
    }
    if (!Number.isFinite(duration) || duration <= 0) throw new Error('Could not read the video length.');
    if (duration > 90) throw new Error('That clip is too long to scan. Trim it to one set (under 90 s) and try again.');

    const W = 128;
    const H = Math.max(48, Math.round((W * video.videoHeight) / Math.max(1, video.videoWidth)));
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('This browser cannot analyse video frames.');

    let samples = await captureByPlaying(video, ctx, W, H, onProgress);
    if (!samples) samples = await captureBySeeking(video, ctx, W, H, f, onProgress);
    if (samples.length < 8) throw new Error('That clip is too short to scan.');

    // Time helper: samples come in time order; median spacing in frames of the chosen fps.
    const n = samples.length;
    const timesMs = samples.map((s) => s.t * 1000);
    const dtMs = timesMs.length > 1 ? (timesMs[n - 1] - timesMs[0]) / (n - 1) : 1000 / f;
    const sampleFps = 1000 / Math.max(1, dtMs);
    const frames = samples.map((s) => s.gray);

    // 1) Quiet window → rest template (median of ~0.25 s of the stillest stretch).
    const stride = Math.max(1, Math.floor((W * H) / 1500));
    const diff: number[] = [];
    for (let i = 1; i < n; i++) {
      let c = 0;
      const a = frames[i - 1];
      const b = frames[i];
      for (let p = 0; p < a.length; p += stride) if (Math.abs(a[p] - b[p]) > 25) c++;
      diff.push(c);
    }
    const win = Math.max(2, Math.min(8, Math.round(0.25 * sampleFps)));
    let qStart = Math.max(0, Math.min(n - win - 1, Math.round(n * 0.15)));
    let bestSum = Infinity;
    for (let i = 0; i + win <= n; i++) {
      let s = 0;
      for (let k = 0; k < win; k++) s += diff[Math.max(0, i + k - 1)] ?? 0;
      if (s < bestSum) {
        bestSum = s;
        qStart = i;
      }
    }
    const tpl = new Uint8Array(W * H);
    const tplBuf = new Uint8Array(win);
    for (let p = 0; p < tpl.length; p++) {
      for (let k = 0; k < win; k++) tplBuf[k] = frames[qStart + k][p];
      tplBuf.sort();
      tpl[p] = tplBuf[win >> 1];
    }

    // 2) Person envelope: columns and rows with the most change over the clip (temporal range,
    // independent of the rest template so the whole movement range of the athlete counts).
    const sStep = Math.max(1, Math.floor(n / 31));
    const colAct = new Float64Array(W);
    const rowAct = new Float64Array(H);
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) {
        let lo = 255;
        let hi = 0;
        for (let sIdx = 0; sIdx < n; sIdx += sStep) {
          const v = frames[sIdx][y * W + x];
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
        const r = hi - lo;
        if (r > 30) {
          colAct[x] += r;
          rowAct[y] += r;
        }
      }
    }
    let mc = 0;
    let mr = 0;
    for (let x = 0; x < W; x++) if (colAct[x] > mc) mc = colAct[x];
    for (let y = 0; y < H; y++) if (rowAct[y] > mr) mr = rowAct[y];
    if (mc < 2 || mr < 2) throw new Error('The picture barely changes in this clip. Check the whole body is in frame and the camera is steady.');
    let x0 = -1;
    let x1 = -1;
    let y0 = -1;
    let y1 = -1;
    for (let x = 0; x < W; x++) {
      if (colAct[x] >= mc * 0.5) {
        if (x0 < 0) x0 = x;
        x1 = x;
      }
    }
    for (let y = 0; y < H; y++) {
      if (rowAct[y] >= mr * 0.5) {
        if (y0 < 0) y0 = y;
        y1 = y;
      }
    }
    if (x0 < 0 || y0 < 0 || x1 - x0 < 8 || y1 - y0 < 16) {
      throw new Error('Could not find the athlete moving in this clip. Check the whole body is in frame and the camera is steady.');
    }

    // 3) Torso patch of the rest template: central columns, upper-middle rows.
    const R = y1 - y0 + 1;
    const px0 = x0 + Math.round((x1 - x0) * 0.1);
    const px1 = x1 - Math.round((x1 - x0) * 0.1);
    const py0 = y0 + Math.round(R * 0.22);
    const py1 = y0 + Math.round(R * 0.62);
    const maxShift = Math.min(90, Math.round(R * 0.5));
    const minShift = -Math.round(maxShift * 0.35);

    // 4) Track the patch's vertical shift in every frame.
    const shifts: number[] = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      const fr = frames[i];
      let best = 0;
      let bestScore = -Infinity;
      for (let s = minShift; s <= maxShift; s++) {
        let dot = 0;
        let nf = 0;
        let nt = 0;
        for (let y = py0; y <= py1; y++) {
          const yt = y + s; // frame row y shows the rest body that was at y + s
          if (yt < 0 || yt >= H) continue;
          const rowF = y * W;
          const rowT = yt * W;
          for (let x = px0; x <= px1; x += 2) {
            const a = fr[rowF + x];
            const b = tpl[rowT + x];
            dot += a * b;
            nf += a * a;
            nt += b * b;
          }
        }
        const score = nf > 0 && nt > 0 ? dot / Math.sqrt(nf * nt) : 0;
        if (score > bestScore) {
          bestScore = score;
          best = s;
        }
      }
      shifts[i] = bestScore >= 0.55 ? best : 0;
    }

    // 5) Smooth lightly (3-frame median), threshold relative to the strongest lift, bridge short
    // pose-change dropouts inside a flight, and find flights.
    const smooth = medianFilter(shifts, 3);
    let peak = 0;
    for (const v of smooth) if (v > peak) peak = v;
    if (peak < 4) return { fps: f, frames: n, flights: [], bodyPx: null, pxPerCm: null };
    const minLiftPx = Math.max(3, Math.round(peak * 0.08));
    const lift = smooth.map((v) => (v > 1 ? v : 0));
    const maxGap = Math.max(1, Math.round(0.08 * sampleFps));
    const flights = flightsFromSeries(lift, timesMs, f, minLiftPx, maxGap);

    return { fps: f, frames: n, flights, bodyPx: null, pxPerCm: null };
  } finally {
    video.removeAttribute('src');
    video.load();
  }
}
