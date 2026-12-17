// Spike Lab video checks: pose-landmark analysis of a standing air spike (side and back views) or a
// kneeling wall arm swing, plus an approach-jump video check that reuses the Jump Lab detector.

import { useEffect, useState } from 'react';
import { POSE_VIEW_INFO, analysePoseVideo } from '../lib/poseCheck';
import type { PoseSummary, PoseView } from '../lib/poseCheck';
import { analyseJumpVideo } from '../lib/jumpDetect';
import type { DetectedFlight } from '../lib/jumpDetect';
import type { CheckAnswer } from '../lib/spikeScoring';

interface Props {
  heightCm?: number;
  handedness?: 'left' | 'right';
  onHints: (hints: Partial<Record<string, CheckAnswer>>) => void;
  onApproachHeight: (cm: number) => void;
}

const VIEWS: PoseView[] = ['side-spike', 'back-spike', 'wall-arm'];

export default function SpikeVideoChecks({ heightCm, handedness, onHints, onApproachHeight }: Props) {
  const [view, setView] = useState<PoseView>('side-spike');
  const [file, setFile] = useState<{ url: string; name: string } | null>(null);
  const [analysing, setAnalysing] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<PoseSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState<string | null>(null);

  const [approach, setApproach] = useState<{ url: string; name: string } | null>(null);
  const [appAnalysing, setAppAnalysing] = useState(false);
  const [appProgress, setAppProgress] = useState<number | null>(null);
  const [jumps, setJumps] = useState<DetectedFlight[] | null>(null);
  const [appMsg, setAppMsg] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (file) URL.revokeObjectURL(file.url);
    };
  }, [file]);
  useEffect(() => {
    return () => {
      if (approach) URL.revokeObjectURL(approach.url);
    };
  }, [approach]);

  const pickView = (v: PoseView) => {
    setView(v);
    setResult(null);
    setError(null);
    setApplied(null);
    setFile(null);
  };

  const onPoseFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile({ url: URL.createObjectURL(f), name: f.name });
    setResult(null);
    setError(null);
    setApplied(null);
  };

  const runPoseCheck = async () => {
    if (!file) return;
    setAnalysing(true);
    setError(null);
    setResult(null);
    setApplied(null);
    setProgress(0);
    let last = -1;
    try {
      const s = await analysePoseVideo(file.url, view, { heightCm, handedness }, (done, total) => {
        const p = Math.round((done / Math.max(total, 0.001)) * 100);
        if (p !== last) {
          last = p;
          setProgress(p);
        }
      });
      setResult(s);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The pose check could not run on this clip.');
    } finally {
      setAnalysing(false);
      setProgress(null);
    }
  };

  const applyHints = () => {
    if (!result) return;
    onHints(result.hints);
    setApplied(`${Object.keys(result.hints).length} checklist answers updated.`);
  };

  const onApproachFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setApproach({ url: URL.createObjectURL(f), name: f.name });
    setJumps(null);
    setAppMsg(null);
  };

  const runApproachCheck = async () => {
    if (!approach) return;
    setAppAnalysing(true);
    setAppMsg(null);
    setJumps(null);
    setAppProgress(0);
    let last = -1;
    try {
      const a = await analyseJumpVideo(approach.url, 30, heightCm, (done, total) => {
        const p = Math.min(100, Math.round((done / Math.max(total, 0.001)) * 100));
        if (p !== last) {
          last = p;
          setAppProgress(p);
        }
      });
      setJumps(a.flights);
      setAppMsg(
        a.flights.length === 0
          ? 'No jump found. Film from the side with a steady phone and the whole body in frame, or enter the approach jump by hand.'
          : `Found ${a.flights.length} jump${a.flights.length > 1 ? 's' : ''} — pick the one that is your approach jump.`,
      );
    } catch (err) {
      setAppMsg(err instanceof Error ? err.message : 'The jump check could not run on this clip.');
    } finally {
      setAppAnalysing(false);
      setAppProgress(null);
    }
  };

  const info = POSE_VIEW_INFO[view];

  return (
    <section id="video-checks" className="mt-8 rounded-md border border-hairline p-6 sm:p-8" aria-labelledby="video-checks-h">
      <p className="type-mono text-ink-eyebrow mb-1">Video checks</p>
      <h2 id="video-checks-h" className="type-heading-md text-ink">
        Let the camera judge your swing.
      </h2>
      <p className="type-body-sm text-ink-muted mt-2 max-w-[760px]">
        Film with any phone. The app finds your shoulders, elbows, wrists, hips, knees and ankles in every frame and
        measures the arm swing for you — all on this device. The answers it suggests are filled into the technique check
        below so you can edit them.
      </p>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* pose check */}
        <div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Video check type">
            {VIEWS.map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => pickView(v)}
                className={`h-[38px] px-4 rounded-full border type-tab transition ${
                  view === v
                    ? 'bg-primary text-on-primary border-primary'
                    : 'text-ink-inactive border-hairline hover:border-ink hover:text-ink'
                }`}
              >
                {POSE_VIEW_INFO[v].label}
              </button>
            ))}
          </div>
          <p className="type-body-sm text-ink-subtle mt-3">{info.tip}</p>

          <label className="mt-4 block border border-dashed border-key-border rounded-md p-5 cursor-pointer hover:border-ink transition-colors">
            <input type="file" accept="video/*" className="hidden" onChange={onPoseFile} />
            <span className="type-body text-ink-soft block">{file ? file.name : 'Choose a video file'}</span>
            <span className="type-body-sm text-ink-muted block mt-1">
              {file ? 'Tap to choose a different clip.' : 'One swing per clip. The video never leaves your device.'}
            </span>
          </label>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={runPoseCheck}
              disabled={!file || analysing}
              className="h-[46px] px-6 rounded-full type-button bg-primary text-on-primary hover:brightness-95 transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {analysing ? `Checking the swing…${progress !== null ? ` ${progress}%` : ''}` : result ? 'Check again' : 'Check the swing'}
            </button>
            {result ? <span className="type-body-sm text-ink-subtle">Hitting arm: {result.hitSide} · {result.framesWithPose} frames analysed</span> : null}
          </div>

          {error ? (
            <p role="status" className="mt-3 type-body-sm text-ink-soft">
              {error}
            </p>
          ) : null}

          {result ? (
            <div className="mt-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {result.metrics.map((m) => (
                  <div key={m.label} className="rounded-md border border-hairline p-4">
                    <p className="type-body-sm text-ink-muted">{m.label}</p>
                    <p className="type-title text-ink mt-1">{m.value}</p>
                    {m.sub ? <p className="type-body-sm text-ink-subtle mt-1">{m.sub}</p> : null}
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={applyHints}
                  className="h-[44px] px-5 rounded-full type-button border border-primary text-primary hover:bg-primary hover:text-on-primary transition"
                >
                  Use these answers in the technique check
                </button>
                {applied ? (
                  <span role="status" className="type-body-sm text-ink-muted">
                    {applied}
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        {/* approach jump check */}
        <div className="lg:border-l lg:border-hairline lg:pl-8">
          <p className="type-mono text-ink-eyebrow mb-1">Approach jump from video</p>
          <p className="type-body-sm text-ink-muted">
            Film a full spike approach jump from the side — the same jump finder as the Jump Lab measures how high your
            feet leave the floor, and the number can fill your approach jump above.
          </p>

          <label className="mt-4 block border border-dashed border-key-border rounded-md p-5 cursor-pointer hover:border-ink transition-colors">
            <input type="file" accept="video/*" className="hidden" onChange={onApproachFile} />
            <span className="type-body text-ink-soft block">{approach ? approach.name : 'Choose an approach-jump video'}</span>
            <span className="type-body-sm text-ink-muted block mt-1">
              {approach ? 'Tap to choose a different clip.' : 'Steady phone, side view, whole body in frame.'}
            </span>
          </label>

          <div className="mt-4">
            <button
              type="button"
              onClick={runApproachCheck}
              disabled={!approach || appAnalysing}
              className="h-[46px] px-6 rounded-full type-button border border-primary text-primary hover:bg-primary hover:text-on-primary transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {appAnalysing ? `Finding the jump…${appProgress !== null ? ` ${appProgress}%` : ''}` : 'Find the approach jump'}
            </button>
          </div>

          {appMsg ? (
            <p role="status" className="mt-3 type-body-sm text-ink-soft">
              {appMsg}
            </p>
          ) : null}

          {jumps && jumps.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Detected approach jumps">
              {jumps.map((f, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    const cm = Number(f.heightCm.toFixed(1));
                    onApproachHeight(cm);
                    setAppMsg(`Approach jump set to ${cm.toFixed(1)} cm.`);
                  }}
                  className="h-[40px] px-4 rounded-full type-tab border border-hairline text-ink hover:border-ink hover:bg-toggle transition"
                >
                  Jump {i + 1}: {(f.flightMs / 1000).toFixed(2)} s → {f.heightCm.toFixed(1)} cm
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
