// Automatic jump detection from video, fully in the browser (no upload, no ML dependency).
//
// How it works: frames are drawn small to a canvas and compared with the per-pixel temporal median
// (the athlete standing at rest in a standing-dominant clip). When the athlete jumps, the rows just
// above the floor become empty — the revealed floor strip touches the floor line, and how high that
// strip climbs is how high the feet are off the floor. Runs of lifted frames give takeoff and
// landing frames → flight time → jump height (h = g·t²/8). The athlete's height is only used to
// turn pixels into a rough cross-check in centimetres.
//
// Limits: a steady camera, the whole body (feet included) in frame, one set per clip. Hand-held
// shaking or a moving camera will confuse it — manual frame marking stays available.
// shortcut: fixed-pixel heuristic, no pose model; upgrade to a pose landmark model if clips need to work handheld.

import { jumpHeightCmFromFlightTimeMs } from './formulas';

export interface DetectedFlight {
  /** Last frame with the feet on the floor. */
  takeoffFrame: number;
  /** First frame back on the floor. */
  landingFrame: number;
  flightFrames: number;
  flightMs: number;
  heightCm: number;
  /** Highest lift of the feet above the floor line, in analysis pixels. */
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
 * Airborne runs in a lift series (lift[i] = pixels the feet are above the floor line in frame i).
 * A single frame below the threshold inside a flight is bridged; runs whose flight time implies
 * less than 4 cm of height are noise and dropped.
 */
export function findFlightsFromLift(lift: number[], fps: number, minLiftPx: number): DetectedFlight[] {
  const n = lift.length;
  if (n < 3 || fps <= 0) return [];
  const air = lift.map((v) => v >= minLiftPx);
  for (let i = 1; i < n - 1; i++) {
    if (!air[i] && air[i - 1] && air[i + 1]) air[i] = true;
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
    const takeoffFrame = Math.max(0, i - 1);
    const landingFrame = Math.min(n, j + 1);
    const flightFrames = landingFrame - takeoffFrame;
    const flightMs = (flightFrames / fps) * 1000;
    const heightCm = jumpHeightCmFromFlightTimeMs(flightMs);
    if (flightFrames >= 2 && heightCm >= 4) {
      let peak = 0;
      for (let k = i; k <= j; k++) peak = Math.max(peak, lift[k]);
      flights.push({ takeoffFrame, landingFrame, flightFrames, flightMs, heightCm, peakLiftPx: peak });
    }
    i = j + 1;
  }
  return flights;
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

/**
 * Scan a video file frame by frame and find every jump in it. Runs only in the browser.
 * `onProgress` reports frames scanned so the UI can show a progress line.
 */
export async function analyseJumpVideo(
  url: string,
  fps: number,
  athleteHeightCm: number | undefined,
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
    const total = Math.max(1, Math.round(duration * f));
    if (total > 1200) throw new Error('That clip is too long to scan. Trim it to one set (about 15 s at 60 fps) and try again.');

    const W = 128;
    const H = Math.max(48, Math.round((W * video.videoHeight) / Math.max(1, video.videoWidth)));
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('This browser cannot analyse video frames.');

    const frames: Uint8Array[] = [];
    for (let i = 0; i < total; i++) {
      const t = Math.min(i / f, Math.max(0, duration - 0.001));
      await seekTo(video, t);
      ctx.drawImage(video, 0, 0, W, H);
      const data = ctx.getImageData(0, 0, W, H).data;
      const gray = new Uint8Array(W * H);
      for (let p = 0, q = 0; p < gray.length; p++, q += 4) {
        gray[p] = (data[q] * 299 + data[q + 1] * 587 + data[q + 2] * 114) / 1000;
      }
      frames.push(gray);
      onProgress?.(i + 1, total);
      // let the UI paint the progress line now and then
      if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0));
    }
    if (frames.length < 4) throw new Error('That clip is too short to scan.');

    // Rest pose: per-pixel temporal median over the clip. In a standing-dominant clip this is the
    // athlete at rest; rows where a frame differs from it near the floor are floor revealed by lifted feet.
    const sampleStep = Math.max(1, Math.floor(frames.length / 31));
    const samples: Uint8Array[] = [];
    for (let i = 0; i < frames.length; i += sampleStep) samples.push(frames[i]);
    const rest = new Uint8Array(W * H);
    const buf = new Uint8Array(samples.length);
    for (let p = 0; p < rest.length; p++) {
      for (let s = 0; s < samples.length; s++) buf[s] = samples[s][p];
      buf.sort();
      rest[p] = buf[buf.length >> 1];
    }

    // Per frame: rows that changed from the rest pose. The lowest changed block that touches the
    // floor is the floor revealed under the lifted feet; its height is the lift.
    const DIFF = 38;
    const minRow = Math.max(2, Math.round(W * 0.015));
    const runTop: number[] = new Array(frames.length).fill(NaN);
    const runBottom: number[] = new Array(frames.length).fill(NaN);
    const rowChanged = new Uint8Array(H);
    for (let i = 0; i < frames.length; i++) {
      rowChanged.fill(0);
      const fr = frames[i];
      for (let p = 0; p < fr.length; p++) {
        const d = fr[p] - rest[p];
        if (d > DIFF || d < -DIFF) rowChanged[(p / W) | 0]++;
      }
      // Rows that changed enough, bridging one-row gaps inside a block.
      const row = new Uint8Array(H);
      for (let y = 0; y < H; y++) row[y] = rowChanged[y] >= minRow ? 1 : 0;
      for (let y = 1; y < H - 1; y++) if (!row[y] && row[y - 1] && row[y + 1]) row[y] = 1;
      // Lowest block of changed rows.
      let y = H - 1;
      while (y >= 0) {
        if (!row[y]) {
          y--;
          continue;
        }
        let top = y;
        let bottom = y;
        while (y > 0 && row[y - 1]) {
          y--;
          top = y;
        }
        runTop[i] = top;
        runBottom[i] = bottom;
        break;
      }
    }

    // Floor line = the lowest row the revealed block reaches across the clip.
    const bottoms = runBottom.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
    if (bottoms.length < 2) {
      throw new Error('Could not make out the floor and the athlete. Keep the whole body (feet included) in frame with a steady camera and try again.');
    }
    const floorY = bottoms[Math.max(0, Math.round((bottoms.length - 1) * 0.9) - 1)];
    // The rest-pose feet row: a revealed block touching the floor starts at or above it.
    const nearFloor = bottoms.filter((b) => b <= floorY).length >= 1;
    if (!nearFloor) throw new Error('Could not make out the floor line. Keep the camera steady with the feet in frame.');

    const rawLift = frames.map((_, i) => {
      if (!Number.isFinite(runTop[i]) || Math.abs(runBottom[i] - floorY) > 2) return 0;
      return Math.max(0, floorY - runTop[i]);
    });
    const lift = medianFilter(rawLift, 3);
    const minLiftPx = 3;
    const flights = findFlightsFromLift(lift, f, minLiftPx);

    // Rough body height in pixels: from the floor up the legs columns revealed at the peak frame.
    let bodyPx: number | null = null;
    if (flights.length) {
      let peak = 0;
      for (let i = 1; i < lift.length; i++) if (lift[i] > lift[peak]) peak = i;
      const fr = frames[peak];
      const cols: number[] = [];
      for (let x = 0; x < W; x++) {
        const p = floorY * W + x;
        const d = fr[p] - rest[p];
        if (d > DIFF || d < -DIFF) cols.push(x);
      }
      const heights: number[] = [];
      for (const x of cols) {
        const bg = fr[floorY * W + x];
        let h = 0;
        for (let y = floorY - 1; y >= 0; y--) {
          if (Math.abs(rest[y * W + x] - bg) > DIFF) h++;
          else break;
        }
        if (h > 0) heights.push(h);
      }
      if (heights.length >= 3) {
        heights.sort((a, b) => a - b);
        const med = heights[heights.length >> 1];
        if (med > 8) bodyPx = med;
      }
    }
    const pxPerCm = athleteHeightCm && bodyPx ? bodyPx / athleteHeightCm : null;

    return { fps: f, frames: frames.length, flights, bodyPx, pxPerCm };
  } finally {
    video.removeAttribute('src');
    video.load();
  }
}
