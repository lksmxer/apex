import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getTest } from '../data/jumpTests';
import { computeTestMetrics } from '../lib/metrics';
import type { JumpSession, JumpTestId } from '../lib/types';
import { MetricKeys } from '../lib/types';
import { useStore } from '../lib/storage';
import { analyseJumpVideo, type VideoAnalysis } from '../lib/jumpDetect';
import { SectionHeader } from '../components/SectionHeader';
import { ChevronLeft, ChevronRight, StepBack, StepForward, Check } from 'lucide-react';

type Mode = 'video' | 'manual';

interface MarkerPair {
  id: string;
  takeoffKey: string;
  landingKey: string;
  label: string;
  inputKey: string;
}

function headline(testId: JumpTestId, m: Record<string, number>) {
  switch (testId) {
    case 'dj':
      return m[MetricKeys.rsi] !== undefined
        ? {
            value: m[MetricKeys.rsi].toFixed(2),
            unit: 'm/s',
            sub: `${((m[MetricKeys.contactTimeMs] ?? 0) / 1000).toFixed(2)} s on the floor — rebound height ÷ time on the floor`,
          }
        : null;
    case 'single-leg':
      return m[MetricKeys.asymmetryPct] !== undefined
        ? { value: m[MetricKeys.asymmetryPct].toFixed(1), unit: '%', sub: 'side-to-side asymmetry' }
        : null;
    case 'loaded':
      return m[MetricKeys.fvSlope] !== undefined
        ? { value: m[MetricKeys.fvSlope].toFixed(2), unit: 'cm/kg', sub: 'height lost per kg added (estimate)' }
        : null;
    case 'repeated-hops':
      return m[MetricKeys.dropoffPct] !== undefined
        ? { value: m[MetricKeys.dropoffPct].toFixed(1), unit: '%', sub: 'height lost from first to last hops' }
        : null;
    default:
      return m[MetricKeys.jumpHeightCm] !== undefined
        ? {
            value: m[MetricKeys.jumpHeightCm].toFixed(1),
            unit: 'cm',
            sub: `${(m[MetricKeys.jumpHeightCm] / 2.54).toFixed(1)} in`,
          }
        : null;
  }
}

export default function TestRunner() {
  const { testId } = useParams();
  const navigate = useNavigate();
  const test = getTest(testId as JumpTestId);
  const athlete = useStore((s) => s.athlete);
  const addSession = useStore((s) => s.addSession);

  const [mode, setMode] = useState<Mode>('manual');
  const [manual, setManual] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [analysis, setAnalysis] = useState<VideoAnalysis | null>(null);
  const [selectedJump, setSelectedJump] = useState<number | null>(null);
  const [analysing, setAnalysing] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [detectMsg, setDetectMsg] = useState<string | null>(null);

  // video state
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [fps, setFps] = useState<number>(30);
  const [estFps, setEstFps] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [markers, setMarkers] = useState<Record<string, number>>({});
  const [activePair, setActivePair] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastRef = useRef<{ mt: number; pf: number }>({ mt: 0, pf: 0 });

  const markerPairs: MarkerPair[] =
    test?.id === 'single-leg'
      ? [
          { id: 'left', takeoffKey: 'leftTakeoff', landingKey: 'leftLanding', label: 'Left leg', inputKey: 'leftFlightMs' },
          { id: 'right', takeoffKey: 'rightTakeoff', landingKey: 'rightLanding', label: 'Right leg', inputKey: 'rightFlightMs' },
        ]
      : [{ id: 'main', takeoffKey: 'takeoff', landingKey: 'landing', label: 'Jump', inputKey: 'flightTimeMs' }];

  useEffect(() => {
    if (activePair === '' && markerPairs[0]) setActivePair(markerPairs[0].id);
  }, [markerPairs, activePair]);

  useEffect(() => {
    if (!test) navigate('/lab', { replace: true });
  }, [test, navigate]);

  useEffect(() => {
    return () => {
      if (fileUrl) URL.revokeObjectURL(fileUrl);
    };
  }, [fileUrl]);

  // requestVideoFrameCallback loop: track current time + estimate fps
  useEffect(() => {
    const v = videoRef.current;
    if (!v || mode !== 'video' || !fileUrl) return;
    let handle = 0;
    const cb = (_now: number, meta: VideoFrameCallbackMetadata) => {
      setCurrentTime(meta.mediaTime);
      if (meta.mediaTime > lastRef.current.mt && meta.presentedFrames > lastRef.current.pf) {
        const est = (meta.presentedFrames - lastRef.current.pf) / (meta.mediaTime - lastRef.current.mt);
        if (est > 10 && est < 480) setEstFps(Math.round(est * 10) / 10);
      }
      lastRef.current = { mt: meta.mediaTime, pf: meta.presentedFrames };
      handle = v.requestVideoFrameCallback(cb);
    };
    handle = v.requestVideoFrameCallback(cb);
    return () => v.cancelVideoFrameCallback(handle);
  }, [mode, fileUrl]);

  if (!test) return null;

  const allFields = [...test.requiredInputs, ...test.optionalInputs];

  const numericManual = useMemo(() => {
    const r: Record<string, number> = {};
    for (const f of allFields) {
      const raw = manual[f.key];
      if (raw !== undefined && raw !== '') {
        const val = Number(raw);
        // Fields shown in a friendlier unit (seconds) are converted back to the stored unit (ms).
        if (Number.isFinite(val)) r[f.key] = f.ui ? Math.round(val * f.ui.factor * 1000) / 1000 : val;
      }
    }
    return r;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manual]);

  const flightInputs = useMemo(() => {
    const r: Record<string, number> = {};
    const f = fps || 30;
    for (const p of markerPairs) {
      const t = markers[p.takeoffKey];
      const l = markers[p.landingKey];
      if (t !== undefined && l !== undefined && l > t) r[p.inputKey] = ((l - t) / f) * 1000;
    }
    return r;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markers, fps, markerPairs]);

  const inputs = mode === 'video' ? { ...numericManual, ...flightInputs } : numericManual;
  const metrics = useMemo(
    () => computeTestMetrics(test.id, inputs, athlete),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [test.id, inputs, athlete],
  );

  const head = headline(test.id, metrics);
  const currentFrame = Math.round(currentTime * (fps || 30));

  const videoCovers = new Set(
    test.id === 'single-leg' ? ['leftFlightMs', 'rightFlightMs'] : ['flightTimeMs'],
  );
  const heightAlternatives = new Set(
    test.id === 'single-leg' ? ['leftCm', 'rightCm'] : ['jumpHeightCm'],
  );
  const visibleFields = allFields.filter(
    (f) => !(mode === 'video' && (videoCovers.has(f.key) || heightAlternatives.has(f.key))),
  );
  const primaryFields = visibleFields.filter((f) => !f.advanced);
  const advancedFields = visibleFields.filter((f) => f.advanced);
  const renderField = (f: (typeof allFields)[number]) => {
    const unit = f.ui?.unit ?? f.unit;
    const step = f.ui?.step ?? f.step;
    const placeholder = f.ui?.placeholder ?? f.placeholder;
    return (
      <label key={f.key} className="block">
        <span className="type-body-sm text-ink-soft flex items-baseline gap-2">
          {f.label}
          {unit ? <span className="text-ink-subtle">{unit}</span> : null}
        </span>
        <input
          type="number"
          inputMode="decimal"
          step={step}
          min={f.min}
          placeholder={placeholder}
          value={manual[f.key] ?? ''}
          onChange={(e) => setManual((m) => ({ ...m, [f.key]: e.target.value }))}
          className="mt-1 w-full h-[50px] px-3 rounded-md border border-hairline type-body focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {f.help ? <span className="type-body-sm text-ink-subtle block mt-1">{f.help}</span> : null}
      </label>
    );
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    setFileUrl(URL.createObjectURL(file));
    setFileName(file.name);
    setMarkers({});
    setAnalysis(null);
    setSelectedJump(null);
    setDetectMsg(null);
    setProgress(null);
    lastRef.current = { mt: 0, pf: 0 };
    setEstFps(null);
  };

  const step = (frames: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.pause();
    const f = fps || 30;
    v.currentTime = Math.max(0, v.currentTime + frames / f);
    setCurrentTime(v.currentTime);
  };

  const mark = (key: string) => setMarkers((m) => ({ ...m, [key]: currentFrame }));

  const jumpLabel = (i: number, f: { flightMs: number; heightCm: number }) =>
    `Jump ${i + 1}: ${(f.flightMs / 1000).toFixed(2)} s → ${f.heightCm.toFixed(1)} cm`;

  // Apply one detected jump to the markers (and, for the drop jump, its contact time).
  const useJump = (index: number) => {
    const fl = analysis?.flights[index];
    if (!fl || !analysis) return;
    setSelectedJump(index);
    if (test.id === 'single-leg') {
      const target = markerPairs.find((p) => p.id === activePair) ?? markerPairs[0];
      setMarkers((m) => ({ ...m, [target.takeoffKey]: fl.takeoffFrame, [target.landingKey]: fl.landingFrame }));
      return;
    }
    setMarkers({ takeoff: fl.takeoffFrame, landing: fl.landingFrame });
    if (test.id === 'dj') {
      if (index > 0) {
        const drop = analysis.flights[index - 1];
        const contactMs = ((fl.takeoffFrame - drop.landingFrame) / analysis.fps) * 1000;
        // The field shows seconds; the form converts back to milliseconds.
        setManual((mm) => ({ ...mm, contactTimeMs: contactMs > 40 && contactMs < 2000 ? (contactMs / 1000).toFixed(2) : '' }));
      } else {
        setManual((mm) => ({ ...mm, contactTimeMs: '' }));
      }
    }
  };

  const applyDetected = (a: VideoAnalysis) => {
    const flights = a.flights;
    if (flights.length === 0) {
      setDetectMsg('No jump found. Check the whole body (feet included) is in frame with a steady camera, or mark the frames by hand below.');
      return;
    }
    const height = (f: (typeof flights)[number]) => `${f.heightCm.toFixed(1)} cm`;
    if (test.id === 'single-leg') {
      const m: Record<string, number> = {};
      m.leftTakeoff = flights[0].takeoffFrame;
      m.leftLanding = flights[0].landingFrame;
      if (flights[1]) {
        m.rightTakeoff = flights[1].takeoffFrame;
        m.rightLanding = flights[1].landingFrame;
      }
      setMarkers(m);
      setSelectedJump(0);
      setDetectMsg(
        flights.length >= 2
          ? `Found ${flights.length} jumps: Jump 1 → left leg, Jump 2 → right leg. Wrong order or sides? Pick the leg tab and click a jump below, or mark the frames by hand.`
          : `Found one jump (${height(flights[0])}), assigned to the left leg. Jump on the other leg and mark it by hand, or film both jumps in one clip.`,
      );
      return;
    }
    if (test.id === 'dj') {
      const idx = flights.length >= 2 ? flights.length - 1 : 0;
      const rebound = flights[idx];
      setSelectedJump(idx);
      setMarkers({ takeoff: rebound.takeoffFrame, landing: rebound.landingFrame });
      if (idx > 0) {
        const drop = flights[idx - 1];
        const contactMs = ((rebound.takeoffFrame - drop.landingFrame) / a.fps) * 1000;
        if (contactMs > 40 && contactMs < 2000) {
          setManual((mm) => ({ ...mm, contactTimeMs: (contactMs / 1000).toFixed(2) }));
        }
        setDetectMsg(
          `Found ${flights.length} jumps: the step-off and the rebound (${(Math.max(contactMs, 0) / 1000).toFixed(2)} s on the floor, rebound height ${height(rebound)}). Pick another jump below if that is not the rebound.`,
        );
      } else {
        setDetectMsg(`Found the rebound: ${height(rebound)}. Enter your time on the floor, or film the step-off and rebound together so it can be measured.`);
      }
      return;
    }
    if (test.id === 'repeated-hops') {
      if (flights.length >= 2) {
        const first = flights[0];
        const last = flights[flights.length - 1];
        setManual((mm) => ({
          ...mm,
          firstHopCm: first.heightCm.toFixed(1),
          lastHopCm: last.heightCm.toFixed(1),
          hopCount: String(flights.length),
        }));
        setDetectMsg(`Found ${flights.length} hops: first ${height(first)}, last ${height(last)}. Edit the first/last heights by hand if needed.`);
      } else {
        setManual((mm) => ({ ...mm, firstHopCm: flights[0].heightCm.toFixed(1) }));
        setDetectMsg(`Found one hop (${height(flights[0])}). Film the whole set so the first and last hops can be compared.`);
      }
      return;
    }
    const bestIdx = flights.reduce((bi, f, i, arr) => (f.flightFrames > arr[bi].flightFrames ? i : bi), 0);
    const best = flights[bestIdx];
    setSelectedJump(bestIdx);
    setMarkers({ takeoff: best.takeoffFrame, landing: best.landingFrame });
    setDetectMsg(
      flights.length === 1
        ? `Found the jump: frames ${best.takeoffFrame} → ${best.landingFrame} (${(best.flightMs / 1000).toFixed(2)} s) → ${height(best)}. Nudge the frames by hand below if they look off.`
        : `Found ${flights.length} jumps — Jump ${bestIdx + 1} (the longest) is selected. Click another jump below to score it instead, then fine-tune the frames by hand.`,
    );
  };

  const runDetect = async () => {
    if (!fileUrl) return;
    setAnalysing(true);
    setDetectMsg(null);
    setAnalysis(null);
    setProgress({ done: 0, total: 0 });
    try {
      // Throttle progress to whole seconds: re-rendering on every captured frame stalls playback.
      let lastShown = -1;
      const a = await analyseJumpVideo(fileUrl, fps || 30, athlete?.heightCm, (done, total) => {
        const step = Math.floor(done);
        if (step !== lastShown) {
          lastShown = step;
          setProgress({ done, total });
        }
      });
      setAnalysis(a);
      applyDetected(a);
    } catch (err) {
      setDetectMsg(err instanceof Error ? err.message : 'Automatic detection did not work on this clip.');
    } finally {
      setAnalysing(false);
    }
  };

  const save = () => {
    if (!athlete) {
      navigate('/athlete');
      return;
    }
    if (Object.keys(metrics).length === 0) return;
    const single = markerPairs.length === 1;
    const session: JumpSession = {
      id: `sess-${Date.now().toString(36)}`,
      athleteId: athlete.id,
      testId: test.id,
      date: new Date().toISOString().slice(0, 10),
      inputs: inputs as Record<string, number | string | boolean>,
      metrics,
      notes: notes.trim() || undefined,
      videoMeta:
        mode === 'video' && single
          ? {
              duration: videoRef.current?.duration ?? 0,
              fps: fps || 30,
              takeoffFrame: markers.takeoff ?? 0,
              landingFrame: markers.landing ?? 0,
            }
          : undefined,
    };
    addSession(session);
    navigate('/results');
  };

  const pair = markerPairs.find((p) => p.id === activePair) ?? markerPairs[0];

  return (
    <div className="max-w-[1069px] mx-auto px-4 md:px-0 pb-[112px] pt-section">
      <button
        type="button"
        onClick={() => navigate('/lab')}
        className="type-body-sm text-ink-subtle hover:text-ink inline-flex items-center gap-1"
      >
        <ChevronLeft size={16} /> All tests
      </button>

      <SectionHeader
        eyebrow={test.shortName}
        title={test.name}
        intro={test.description}
      />

      {/* protocol + cues */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-md border border-hairline p-6">
          <p className="type-mono text-ink-eyebrow mb-3">Protocol</p>
          <ol className="space-y-2">
            {test.protocolSteps.map((s, i) => (
              <li key={i} className="type-body-sm text-ink-muted flex gap-3">
                <span className="text-ink-subtle">{i + 1}.</span>
                {s}
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-md border border-hairline p-6">
          <p className="type-mono text-ink-eyebrow mb-3">Coaching cues</p>
          <ul className="space-y-2">
            {test.coachingCues.map((c) => (
              <li key={c} className="type-body-sm text-ink-muted flex gap-3">
                <Check size={15} className="text-ink-subtle shrink-0 mt-0.5" />
                {c}
              </li>
            ))}
          </ul>
          <p className="type-mono text-ink-eyebrow mt-5 mb-2">Common faults</p>
          <ul className="space-y-2">
            {test.commonFaults.map((c) => (
              <li key={c} className="type-body-sm text-ink-subtle flex gap-3">
                <span className="text-ink-inactive">·</span>
                {c}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* mode switch */}
      {test.supportsVideo ? (
        <div className="mt-8 flex items-center gap-1 rounded-full bg-toggle p-1 w-fit">
          {(['video', 'manual'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`h-[38px] px-4 rounded-full type-tab capitalize ${
                mode === m ? 'bg-primary text-on-primary' : 'text-ink-inactive'
              }`}
            >
              {m === 'video' ? 'Mark from video' : 'Enter results'}
            </button>
          ))}
        </div>
      ) : null}

      {/* video panel */}
      {mode === 'video' && test.supportsVideo ? (
        <div className="mt-6 rounded-md border border-hairline p-6">
          {!fileUrl ? (
            <label className="block border border-dashed border-key-border rounded-md p-10 text-center cursor-pointer hover:border-ink transition-colors">
              <input type="file" accept="video/*" className="hidden" onChange={onFile} />
              <span className="type-body text-ink-soft">Choose a video file</span>
              <span className="type-body-sm text-ink-muted block mt-1">
                Prop the phone steady, keep your whole body in frame, film at 60 fps or more. The video never leaves your device.
              </span>
            </label>
          ) : (
            <div>
              <div className="flex flex-col lg:flex-row gap-6">
                <div className="flex-1">
                  <video
                    ref={videoRef}
                    src={fileUrl}
                    controls
                    playsInline
                    className="w-full rounded-md bg-black aspect-video"
                  />
                  <p className="type-body-sm text-ink-muted mt-2 truncate">{fileName}</p>
                </div>
                <div className="w-full lg:w-[300px] space-y-4">
                  <div>
                    <p className="type-body-sm text-ink-soft mb-1">
                      Frames per second
                      {estFps ? <span className="text-ink-subtle"> (detected ~{estFps})</span> : null}
                    </p>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      value={fps}
                      onChange={(e) => setFps(Number(e.target.value) || 30)}
                      className="w-full h-[46px] px-3 rounded-md border border-hairline type-body"
                    />
                  </div>
                  <p className="type-mono text-ink-eyebrow">Frame {currentFrame}</p>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => step(-10)} className="h-[44px] px-3 rounded-md border border-hairline text-ink hover:border-ink" aria-label="Back 10 frames">
                      <StepBack size={18} strokeWidth={1.5} />
                    </button>
                    <button type="button" onClick={() => step(-1)} className="h-[44px] px-3 rounded-md border border-hairline text-ink hover:border-ink" aria-label="Back 1 frame">
                      <ChevronLeft size={18} strokeWidth={1.5} />
                    </button>
                    <button type="button" onClick={() => step(1)} className="h-[44px] px-3 rounded-md border border-hairline text-ink hover:border-ink" aria-label="Forward 1 frame">
                      <ChevronRight size={18} strokeWidth={1.5} />
                    </button>
                    <button type="button" onClick={() => step(10)} className="h-[44px] px-3 rounded-md border border-hairline text-ink hover:border-ink" aria-label="Forward 10 frames">
                      <StepForward size={18} strokeWidth={1.5} />
                    </button>
                  </div>

                  {markerPairs.length > 1 ? (
                    <div className="flex items-center gap-1 rounded-full bg-toggle p-1 w-fit">
                      {markerPairs.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setActivePair(p.id)}
                          className={`h-[38px] px-3 rounded-full type-tab ${
                            activePair === p.id ? 'bg-primary text-on-primary' : 'text-ink-inactive'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  ) : null}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => mark(pair.takeoffKey)}
                      className="flex-1 h-[50px] rounded-md border border-ink type-button text-ink hover:bg-ink hover:text-on-primary transition-colors"
                    >
                      Mark takeoff
                    </button>
                    <button
                      type="button"
                      onClick={() => mark(pair.landingKey)}
                      className="flex-1 h-[50px] rounded-md border border-ink type-button text-ink hover:bg-ink hover:text-on-primary transition-colors"
                    >
                      Mark landing
                    </button>
                  </div>

                  <div className="space-y-1 type-body-sm text-ink-muted">
                    {markerPairs.map((p) => (
                      <p key={p.id}>
                        {p.label}: takeoff{' '}
                        <span className="text-ink-soft">{markers[p.takeoffKey] ?? '—'}</span> · landing{' '}
                        <span className="text-ink-soft">{markers[p.landingKey] ?? '—'}</span>
                      </p>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-hairline">
                <p className="type-mono text-ink-eyebrow mb-1">Automatic detection</p>
                <p className="type-body-sm text-ink-muted">
                  Finds takeoff and landing for you. Works best with a steady phone, the whole body in frame and one set per clip. Check the frame rate above first — it does the timing.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={runDetect}
                    disabled={analysing}
                    className="h-[44px] px-5 rounded-full type-button bg-primary text-on-primary hover:brightness-95 transition disabled:opacity-50 disabled:cursor-wait"
                  >
                    {analysing
                      ? `Scanning video…${progress?.total ? ` ${Math.min(100, Math.round((progress.done / progress.total) * 100))}%` : ''}`
                      : analysis
                        ? 'Scan again'
                        : 'Find the jump automatically'}
                  </button>
                  {analysis ? (
                    <span className="type-body-sm text-ink-subtle">
                      {analysis.frames} frames at {analysis.fps} fps
                      {analysis.pxPerCm && analysis.flights[0]
                        ? ` · pixel check: feet rise ≈ ${(analysis.flights[0].peakLiftPx / analysis.pxPerCm).toFixed(0)} cm from your ${athlete?.heightCm} cm height`
                        : ''}
                    </span>
                  ) : null}
                </div>
                {detectMsg ? (
                  <p role="status" className="mt-3 type-body-sm text-ink-soft">
                    {detectMsg}
                  </p>
                ) : null}

                {analysis && analysis.flights.length > 0 ? (
                  <div className="mt-4">
                    {test.id === 'repeated-hops' ? (
                      <div className="flex flex-wrap gap-2" aria-label="Detected hops">
                        {analysis.flights.map((f, i) => (
                          <span
                            key={i}
                            className="inline-flex h-[34px] items-center px-3 rounded-full border border-hairline type-tab text-ink-muted"
                          >
                            Hop {i + 1}: {f.heightCm.toFixed(1)} cm
                          </span>
                        ))}
                      </div>
                    ) : (
                      <>
                        <p className="type-mono text-ink-eyebrow mb-2">
                          {test.id === 'single-leg'
                            ? `Detected jumps — click one to assign it to the ${activePair === 'right' ? 'right' : 'left'} leg`
                            : 'Detected jumps — click one to score it'}
                        </p>
                        <div className="flex flex-wrap gap-2" role="group" aria-label="Detected jumps">
                          {analysis.flights.map((f, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => useJump(i)}
                              aria-pressed={selectedJump === i}
                              className={`h-[40px] px-4 rounded-full type-tab border transition ${
                                selectedJump === i
                                  ? 'bg-primary text-on-primary border-primary'
                                  : 'border-hairline text-ink hover:border-ink'
                              }`}
                            >
                              {jumpLabel(i, f)}
                            </button>
                          ))}
                        </div>
                        <p className="type-body-sm text-ink-subtle mt-2">
                          {test.id === 'dj' && analysis.flights.length >= 2
                            ? 'The jump after the step-off is scored as the rebound; the jump before it gives the time on the floor.'
                            : 'The selected jump is on the markers above. Use the frame buttons and Mark takeoff / Mark landing to fine-tune.'}
                        </p>
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* plain-language inputs: jump height first; specialist measurements are folded away */}
      {primaryFields.length > 0 ? (
        <div className="mt-6">
          <p className="type-mono text-ink-eyebrow mb-1">What you measured</p>
          <p className="type-body-sm text-ink-muted mb-4">
            Fill in what you know. Jump height in centimetres is enough to save the test.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {primaryFields.map(renderField)}
          </div>
        </div>
      ) : null}

      {advancedFields.length > 0 ? (
        <details className="mt-6 rounded-md border border-hairline p-5">
          <summary className="type-body-sm text-ink-soft cursor-pointer select-none">
            Other ways to measure (advanced)
            <span className="text-ink-subtle"> — air time, extra scores and timers</span>
          </summary>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {advancedFields.map(renderField)}
          </div>
        </details>
      ) : null}

      {/* live result */}
      <div className="mt-8 rounded-md border border-hairline p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="type-mono text-ink-eyebrow mb-1">Live {test.primaryMetric}</p>
          {head ? (
            <p className="type-heading-md text-ink">
              {head.value}
              <span className="type-body text-ink-muted ml-1">{head.unit}</span>
            </p>
          ) : (
            <p className="type-body text-ink-muted">Enter an input to calculate.</p>
          )}
          {head?.sub ? <p className="type-body-sm text-ink-muted mt-1">{head.sub}</p> : null}
        </div>
        <div className="flex flex-col gap-2 w-full sm:w-auto">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes (optional)"
            rows={2}
            className="w-full sm:w-[280px] rounded-md border border-hairline p-3 type-body-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <button
            type="button"
            onClick={save}
            disabled={Object.keys(metrics).length === 0}
            className="h-[50px] px-6 rounded-md type-button text-on-primary bg-primary hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Save session
          </button>
        </div>
      </div>

      <p className="type-body-sm text-ink-subtle mt-6 max-w-[640px]">
        Estimates for training guidance, not medical or lab-grade assessment. Land in the same
        extended position you took off from and film at ≥120 fps for the most honest flight time.
      </p>
    </div>
  );
}
