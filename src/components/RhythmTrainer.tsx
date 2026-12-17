// Approach rhythm trainer: audio clicks for a 3- or 4-step approach that accelerates into the plant.
// Clicks are synthesised with WebAudio (no audio files): short ticks for the steps, a brighter, longer
// clack for the plant/takeoff, then a rest before the next rep.

import { useEffect, useRef, useState } from 'react';

type Pattern = 3 | 4;

const LABELS: Record<Pattern, string[]> = {
  3: ['Step 1', 'Step 2', 'Plant'],
  4: ['Step 1', 'Step 2', 'Step 3', 'Plant'],
};

// Gap multipliers: each gap is this many "last-step intervals" long. Earlier steps are slower.
const GAPS: Record<Pattern, number[]> = {
  3: [1.22, 1.0],
  4: [1.3, 1.12, 1.0],
};

const REST_MS = 1500;

export default function RhythmTrainer() {
  const [pattern, setPattern] = useState<Pattern>(4);
  const [tempo, setTempo] = useState(3.4); // steps per second on the last steps
  const [accelerate, setAccelerate] = useState(true);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(-1);
  const [reps, setReps] = useState(0);
  const [status, setStatus] = useState<string>('Press start, then run the approach on the clicks.');

  const ctxRef = useRef<AudioContext | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      ctxRef.current?.close().catch(() => undefined);
    };
  }, []);

  const click = (ctx: AudioContext, at: number, kind: 'step' | 'plant') => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'plant' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(kind === 'plant' ? 1040 : 660, at);
    if (kind === 'plant') osc.frequency.exponentialRampToValueAtTime(520, at + 0.09);
    const dur = kind === 'plant' ? 0.11 : 0.05;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(kind === 'plant' ? 0.32 : 0.16, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + dur + 0.02);
  };

  const stop = () => {
    clearTimers();
    setRunning(false);
    setBeat(-1);
    setStatus('Stopped.');
  };

  const start = () => {
    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) {
      setStatus('This browser cannot play the rhythm audio.');
      return;
    }
    try {
      if (!ctxRef.current) ctxRef.current = new AudioCtor();
      const ctx = ctxRef.current;
      ctx.resume().catch(() => undefined);
    } catch {
      setStatus('Could not start the audio.');
      return;
    }
    const ctx = ctxRef.current!;
    const labels = LABELS[pattern];
    const gaps = GAPS[pattern];
    const lastStep = 1 / Math.max(1.5, tempo);
    setRunning(true);
    setReps(0);
    setStatus('Count-in…');

    let origin = ctx.currentTime + 0.25;
    let time = origin;

    const scheduleRep = (rep: number) => {
      const t0 = time;
      // click the first step now (scheduled) and each following one
      click(ctx, t0, 'step');
      const times = [t0];
      for (let i = 0; i < gaps.length; i++) {
        const gap = lastStep * (accelerate ? gaps[i] : 1);
        time += gap;
        times.push(time);
        click(ctx, time, i === gaps.length - 1 ? 'plant' : 'step');
      }
      // visual beat + status updates synced to audio time
      times.forEach((t, i) => {
        const delay = Math.max(0, (t - ctx.currentTime) * 1000);
        timersRef.current.push(
          window.setTimeout(() => {
            setBeat(i);
            setStatus(`${labels[i]}${i === labels.length - 1 ? ' — jump!' : ''} · rep ${rep + 1}`);
          }, delay),
        );
      });
      const nextAt = time + REST_MS / 1000;
      const restDelay = Math.max(0, (time - ctx.currentTime) * 1000) + 120;
      timersRef.current.push(
        window.setTimeout(() => {
          setBeat(-1);
          setStatus(`Rest… next rep in ${(REST_MS / 1000).toFixed(1)} s`);
        }, restDelay),
      );
      time = nextAt;
      const nextDelay = Math.max(0, (nextAt - ctx.currentTime) * 1000);
      timersRef.current.push(
        window.setTimeout(() => {
          setReps(rep + 1);
          scheduleRep(rep + 1);
        }, nextDelay),
      );
    };

    scheduleRep(0);
  };

  const labels = LABELS[pattern];

  return (
    <div className="rounded-md border border-hairline p-6">
      <p className="type-mono text-ink-eyebrow mb-1">Approach rhythm trainer</p>
      <p className="type-body-sm text-ink-muted mb-4">
        Clicks for a 3- or 4-step approach: slow first steps, fast plant. Start it, stand back, and start your run-up on the first click.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 rounded-full bg-toggle p-1 w-fit" role="group" aria-label="Approach pattern">
          {([3, 4] as Pattern[]).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={pattern === n}
              onClick={() => {
                if (running) stop();
                setPattern(n);
              }}
              className={`h-[36px] px-4 rounded-full type-tab transition ${
                pattern === n ? 'bg-primary text-on-primary' : 'text-ink-inactive hover:text-ink'
              }`}
            >
              {n}-step
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-pressed={accelerate}
          onClick={() => setAccelerate((v) => !v)}
          className={`h-[36px] px-4 rounded-full border type-tab transition ${
            accelerate ? 'bg-primary text-on-primary border-primary' : 'border-hairline text-ink-inactive hover:border-ink hover:text-ink'
          }`}
        >
          {accelerate ? 'Accelerate into the plant' : 'Steady tempo'}
        </button>
      </div>

      <label className="block mt-5">
        <span className="type-body-sm text-ink-soft flex items-baseline justify-between gap-4">
          <span>Plant tempo</span>
          <span className="text-ink tabular-nums">{tempo.toFixed(1)} steps/s</span>
        </span>
        <input
          type="range"
          min={2.2}
          max={4.6}
          step={0.1}
          value={tempo}
          onChange={(e) => setTempo(Number(e.target.value))}
          className="w-full mt-2"
          aria-label="Plant tempo in steps per second"
        />
        <span className="type-body-sm text-ink-subtle block">
          How fast your last steps are — 3.4 is a brisk approach, 2.6 is a slow one.
        </span>
      </label>

      <div className="mt-5 flex flex-wrap gap-2" aria-hidden="true">
        {labels.map((l, i) => (
          <span
            key={l}
            className={`h-[38px] px-4 rounded-full type-tab inline-flex items-center transition ${
              beat === i
                ? i === labels.length - 1
                  ? 'bg-primary text-on-primary'
                  : 'bg-key-border text-ink'
                : 'bg-toggle text-ink-inactive'
            }`}
          >
            {l}
          </span>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={running ? stop : start}
          className={`h-[48px] px-6 rounded-full type-button transition ${
            running
              ? 'border border-hairline text-ink hover:border-ink'
              : 'bg-primary text-on-primary hover:brightness-95'
          }`}
        >
          {running ? 'Stop' : 'Start the clicks'}
        </button>
        <p className="type-body-sm text-ink-muted" role="status" aria-live="polite">
          {status}
          {running ? ` · ${reps} done` : ''}
        </p>
      </div>
    </div>
  );
}
