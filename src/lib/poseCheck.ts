// Pose-based spike checks. MediaPipe Pose Landmarker (vendored in /pose, WASM in the browser)
// finds 33 body landmarks per frame: shoulders, elbows, wrists, hips, knees, ankles. Pure functions
// below turn landmark series into plain metrics and suggested checklist answers; no cloud, no LLM.

import type { CheckAnswer } from './spikeScoring';

export type PoseView = 'side-spike' | 'back-spike' | 'wall-arm';

export interface PosePoint {
  /** 0..1 across the frame width. */
  x: number;
  /** 0..1 down the frame height. */
  y: number;
  /** Landmark visibility 0..1 (optional in tests). */
  v?: number;
}

export interface PoseFrame {
  /** Media time in seconds. */
  t: number;
  /** 33 landmarks in MediaPipe order. */
  pts: PosePoint[];
}

export const LM = {
  nose: 0,
  lShoulder: 11,
  rShoulder: 12,
  lElbow: 13,
  rElbow: 14,
  lWrist: 15,
  rWrist: 16,
  lHip: 23,
  rHip: 24,
  lKnee: 25,
  rKnee: 26,
  lAnkle: 27,
  rAnkle: 28,
} as const;

export const POSE_VIEW_INFO: Record<PoseView, { label: string; tip: string; filename: string }> = {
  'side-spike': {
    label: 'Standing spike · side view',
    tip: 'Film from the side, 3–4 m away, phone at hip height, full body in frame. Jump and swing once.',
    filename: 'spike-side.mp4',
  },
  'back-spike': {
    label: 'Standing spike · back view',
    tip: 'Film from behind the athlete, facing the net, full body in frame. Jump and swing once.',
    filename: 'spike-back.mp4',
  },
  'wall-arm': {
    label: 'Wall arm swing · side view (kneeling)',
    tip: 'Kneel or stand side-on at a wall, hitting shoulder toward the camera. Swing the hitting arm up once without jumping.',
    filename: 'wall-arm-swing.mp4',
  },
};

export interface PoseMetric {
  label: string;
  value: string;
  sub?: string;
}

export interface PoseSummary {
  view: PoseView;
  framesWithPose: number;
  hitSide: 'left' | 'right';
  metrics: PoseMetric[];
  /** Suggested answers for the technique checklist, e.g. { 'contact-high': 'yes' }. */
  hints: Partial<Record<string, CheckAnswer>>;
}

type XY = { x: number; y: number };

const seen = (p: PosePoint | undefined): p is PosePoint => !!p && (p.v ?? 1) >= 0.35;
const mid = (a: XY, b: XY): XY => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a: XY, b: XY): number => Math.hypot(a.x - b.x, a.y - b.y);
const median = (ns: number[]): number => {
  const s = [...ns].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1] : 0;
};

/** Angle at b, in degrees (180 = fully straight). */
export function angleDeg(a: XY, b: XY, c: XY): number {
  const v1 = { x: a.x - b.x, y: a.y - b.y };
  const v2 = { x: c.x - b.x, y: c.y - b.y };
  const m = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y);
  if (m === 0) return 0;
  const cos = Math.max(-1, Math.min(1, (v1.x * v2.x + v1.y * v2.y) / m));
  return (Math.acos(cos) * 180) / Math.PI;
}

const answer = (yes: boolean, partly: boolean): CheckAnswer => (yes ? 'yes' : partly ? 'partly' : 'no');

/**
 * Turn a landmark series into spike metrics + checklist hints.
 * `aspect` is videoWidth / videoHeight, so x and y share one unit.
 */
export function summarisePose(
  frames: PoseFrame[],
  view: PoseView,
  opts: { aspect: number; heightCm?: number; handedness?: 'left' | 'right' },
): PoseSummary {
  const aspect = opts.aspect > 0 ? opts.aspect : 1;
  const core = [LM.lShoulder, LM.rShoulder, LM.lHip, LM.rHip];
  const usable = frames.filter((f) => f.pts && f.pts.length >= 29 && core.every((i) => seen(f.pts[i])));
  if (usable.length < 3) {
    throw new Error('Could not see the whole body. Film from the side or behind with the full body in frame and good light.');
  }
  const P = (f: PoseFrame, i: number): XY => ({ x: f.pts[i].x * aspect, y: f.pts[i].y });

  const torsoLen = Math.max(
    0.01,
    median(
      usable.map((f) =>
        dist(mid(P(f, LM.lShoulder), P(f, LM.rShoulder)), mid(P(f, LM.lHip), P(f, LM.rHip))),
      ),
    ),
  );

  // Who is hitting: handedness from the profile, else the arm that reaches higher.
  let side: 'left' | 'right';
  if (opts.handedness) {
    side = opts.handedness;
  } else {
    const best = (wrist: number): number => {
      let m = -Infinity;
      for (const f of usable) {
        if (!seen(f.pts[wrist]) || !seen(f.pts[LM.lShoulder]) || !seen(f.pts[LM.rShoulder])) continue;
        const sh = mid(P(f, LM.lShoulder), P(f, LM.rShoulder));
        m = Math.max(m, (sh.y - P(f, wrist).y) / torsoLen);
      }
      return m;
    };
    side = best(LM.lWrist) > best(LM.rWrist) ? 'left' : 'right';
  }
  const ids =
    side === 'left'
      ? { sh: LM.lShoulder, el: LM.lElbow, wr: LM.lWrist, osh: LM.rShoulder, ank: LM.lAnkle, oank: LM.rAnkle }
      : { sh: LM.rShoulder, el: LM.rElbow, wr: LM.rWrist, osh: LM.lShoulder, ank: LM.rAnkle, oank: LM.lAnkle };

  const rows = usable
    .filter((f) => seen(f.pts[ids.sh]) && seen(f.pts[ids.el]) && seen(f.pts[ids.wr]))
    .map((f) => {
      const s = P(f, ids.sh);
      const e = P(f, ids.el);
      const w = P(f, ids.wr);
      const shMid = mid(P(f, LM.lShoulder), P(f, LM.rShoulder));
      return {
        t: f.t,
        frame: f,
        s,
        e,
        w,
        ratio: (shMid.y - w.y) / torsoLen,
        elbowAngle: angleDeg(s, e, w),
        elbowAbove: (s.y - e.y) / torsoLen,
      };
    });
  if (rows.length < 3) {
    throw new Error('Could not follow the hitting arm. Keep the whole body in frame and film from the side or behind.');
  }

  let peakIdx = 0;
  for (let i = 1; i < rows.length; i++) if (rows[i].ratio > rows[peakIdx].ratio) peakIdx = i;
  const peak = rows[peakIdx];
  let lowIdx = peakIdx;
  for (let i = 0; i <= peakIdx; i++) if (rows[i].ratio < rows[lowIdx].ratio) lowIdx = i;
  const backswing = Math.max(0, -rows[lowIdx].ratio); // torso lengths the wrist dropped below shoulder level
  const swingTime = Math.max(0, peak.t - rows[lowIdx].t);

  if (view === 'back-spike') {
    // Back view: how the shoulders turn at the top, and where the feet land.
    const pf = peak.frame;
    let shoulderTilt = 0;
    if (seen(pf.pts[ids.sh]) && seen(pf.pts[ids.osh])) {
      shoulderTilt = (P(pf, ids.osh).y - P(pf, ids.sh).y) / torsoLen; // hitting shoulder above the other
    }
    const last = rows[rows.length - 1].frame;
    let stance = 0;
    if (seen(last.pts[LM.lAnkle]) && seen(last.pts[LM.rAnkle]) && seen(last.pts[LM.lShoulder]) && seen(last.pts[LM.rShoulder])) {
      const shoulders = Math.max(0.01, dist(P(last, LM.lShoulder), P(last, LM.rShoulder)));
      stance = dist(P(last, LM.lAnkle), P(last, LM.rAnkle)) / shoulders;
    }
    const hints: Partial<Record<string, CheckAnswer>> = {
      'rotation-shoulder': answer(shoulderTilt >= 0.04, shoulderTilt >= -0.02),
      'contact-elbow': answer(peak.elbowAbove >= 0.03, peak.elbowAbove >= -0.05),
      'landing-two-feet': answer(stance >= 0.55 && stance <= 2.4, stance > 0.3),
    };
    return {
      view,
      framesWithPose: usable.length,
      hitSide: side,
      hints,
      metrics: [
        {
          label: 'Hitting shoulder',
          value: `${shoulderTilt >= 0 ? '+' : ''}${(shoulderTilt * 100).toFixed(0)}%`,
          sub: 'higher than the other shoulder at the top (torso lengths)',
        },
        { label: 'Elbow at contact', value: peak.elbowAbove >= 0 ? 'Above shoulder' : 'Below shoulder' },
        { label: 'Arm straightness', value: `${Math.round(peak.elbowAngle)}°`, sub: '180° is a straight arm' },
        { label: 'Landing stance', value: stance ? `${stance.toFixed(1)}×` : '—', sub: 'ankle width vs shoulder width at the end' },
      ],
    };
  }

  // Side views (standing spike or kneeling wall arm swing).
  const metrics: PoseMetric[] = [
    { label: 'Arm straightness at the top', value: `${Math.round(peak.elbowAngle)}°`, sub: '180° is a straight arm' },
    {
      label: 'Backswing depth',
      value: backswing >= 0.02 ? `${backswing.toFixed(2)} torso` : 'No drop',
      sub: backswing >= 0.02 ? 'hitting wrist below shoulder level before the swing' : 'wrist stayed at or above shoulder level',
    },
    { label: 'Swing time', value: `${swingTime.toFixed(2)} s`, sub: 'from backswing low point to the top' },
  ];

  if (view === 'side-spike') {
    metrics.push({
      label: 'High elbow',
      value: peak.elbowAbove >= 0 ? 'Above shoulder' : 'Below shoulder',
    });
    // Estimate how high the hitting hand reached, scaled from the athlete's height.
    if (opts.heightCm) {
      const spans: number[] = [];
      let groundY = -Infinity;
      for (const f of usable) {
        if (seen(f.pts[LM.lAnkle]) && seen(f.pts[LM.rAnkle]) && seen(f.pts[LM.nose])) {
          const a = mid(P(f, LM.lAnkle), P(f, LM.rAnkle));
          groundY = Math.max(groundY, a.y);
          spans.push(a.y - P(f, LM.nose).y);
        }
      }
      const span = median(spans);
      if (span > 0.01 && Number.isFinite(groundY)) {
        // nose sits a little below the crown (~8% of standing height)
        const estCm = (opts.heightCm * (groundY - peak.w.y)) / (span * 1.08);
        metrics.push({
          label: 'Hand peak (estimated)',
          value: `${Math.round(estCm)} cm`,
          sub: 'hitting hand height, scaled from your height',
        });
      }
    }
  }

  const hints: Partial<Record<string, CheckAnswer>> = {
    'contact-elbow': answer(peak.elbowAbove >= 0.03, peak.elbowAbove >= -0.05),
    'arm-back': answer(backswing >= 0.18, backswing >= 0.05),
    'arm-punch': answer(swingTime <= 0.5, swingTime <= 0.8),
  };
  if (view === 'side-spike') {
    hints['contact-high'] = answer(peak.elbowAngle >= 160 && peak.ratio >= 1.05, peak.elbowAngle >= 140 && peak.ratio >= 0.85);
  }

  return { view, framesWithPose: usable.length, hitSide: side, metrics, hints };
}

/* ------------------------------------------------------------------ browser loading + video */

interface LandmarkerLike {
  detectForVideo(video: HTMLVideoElement, timestampMs: number): { landmarks?: PosePoint[][] };
}

let landmarkerPromise: Promise<LandmarkerLike> | null = null;

/** Load the pose landmarker from the vendored files under /pose (WASM; ~24 MB, all local). */
export function loadPoseLandmarker(): Promise<LandmarkerLike> {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const modUrl = new URL('pose/vision_bundle.mjs', document.baseURI).href;
      const loader = new Function('u', 'return import(u)') as (u: string) => Promise<any>;
      const mod = await loader(modUrl);
      const fileset = await mod.FilesetResolver.forVisionTasks(new URL('pose/wasm', document.baseURI).href);
      const modelAssetPath = new URL('pose/pose_landmarker_lite.task', document.baseURI).href;
      const make = (delegate: 'GPU' | 'CPU') =>
        mod.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath, delegate },
          runningMode: 'VIDEO',
          numPoses: 1,
        });
      try {
        return await make('GPU');
      } catch {
        return await make('CPU');
      }
    })().catch((e) => {
      landmarkerPromise = null;
      throw e;
    });
  }
  return landmarkerPromise;
}

function seekTo(video: HTMLVideoElement, t: number): Promise<void> {
  return new Promise((resolve, reject) => {
    if (Math.abs(video.currentTime - t) < 1e-4 && video.readyState >= 2) return resolve();
    const ok = () => {
      cleanup();
      resolve();
    };
    const bad = () => {
      cleanup();
      reject(new Error('Could not read this video file.'));
    };
    const cleanup = () => {
      video.removeEventListener('seeked', ok);
      video.removeEventListener('error', bad);
    };
    video.addEventListener('seeked', ok);
    video.addEventListener('error', bad);
    video.currentTime = t;
  });
}

/**
 * Analyse a spike video: sample frames while the clip plays, run the landmarker on each frame,
 * then summarise. `onProgress` gets (media seconds, duration).
 */
export async function analysePoseVideo(
  url: string,
  view: PoseView,
  opts: { heightCm?: number; handedness?: 'left' | 'right' },
  onProgress?: (done: number, total: number) => void,
): Promise<PoseSummary> {
  const landmarker = await loadPoseLandmarker();
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = url;

  try {
    await new Promise<void>((resolve, reject) => {
      video.addEventListener('loadeddata', () => resolve(), { once: true });
      video.addEventListener('error', () => reject(new Error('Could not read this video file.')), { once: true });
    });
    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) throw new Error('Could not read the video length.');
    if (duration > 90) throw new Error('That clip is too long. Trim it to one swing (under 90 s) and try again.');
    const frames: PoseFrame[] = [];

    if (typeof video.requestVideoFrameCallback === 'function') {
      video.playbackRate = 1;
      await new Promise<void>((resolve, reject) => {
        let finished = false;
        const finish = () => {
          if (finished) return;
          finished = true;
          video.removeEventListener('ended', finish);
          try {
            video.pause();
          } catch {
            /* ignore */
          }
          resolve();
        };
        const onFrame = (_now: number, meta: VideoFrameCallbackMetadata) => {
          if (finished) return;
          try {
            const res = landmarker.detectForVideo(video, Math.round(meta.mediaTime * 1000));
            const lm = res.landmarks?.[0];
            if (lm && lm.length >= 29) {
              frames.push({ t: meta.mediaTime, pts: lm.map((p) => ({ x: p.x, y: p.y, v: p.v })) });
            }
          } catch {
            /* skip a bad frame */
          }
          onProgress?.(Math.min(meta.mediaTime, duration), duration);
          if (video.ended || frames.length >= 420) {
            finish();
            return;
          }
          video.requestVideoFrameCallback(onFrame);
        };
        video.addEventListener('error', () => reject(new Error('Could not play this video.')), { once: true });
        video.requestVideoFrameCallback(onFrame);
        video.play().catch(() => reject(new Error('The browser blocked video playback for this check.')));
      });
    } else {
      // Fallback: step through the clip at 12 frames a second.
      const step = 1 / 12;
      const total = Math.min(420, Math.max(1, Math.ceil(duration / step)));
      for (let i = 0; i < total; i++) {
        const t = Math.min(i * step, Math.max(0, duration - 0.001));
        await seekTo(video, t);
        const res = landmarker.detectForVideo(video, Math.round(t * 1000));
        const lm = res.landmarks?.[0];
        if (lm && lm.length >= 29) frames.push({ t, pts: lm.map((p) => ({ x: p.x, y: p.y, v: p.v })) });
        onProgress?.(t, duration);
      }
    }

    if (frames.length < 3) {
      throw new Error('No person found in the clip. Keep the whole body in frame, fill the frame with the athlete, and try again.');
    }
    const aspect = video.videoWidth / Math.max(1, video.videoHeight);
    return summarisePose(frames, view, { aspect, heightCm: opts.heightCm, handedness: opts.handedness });
  } finally {
    video.removeAttribute('src');
    video.load();
  }
}
