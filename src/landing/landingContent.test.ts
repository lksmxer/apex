// The landing page shows screenshots-as-markup of the app. They must be the app's real output
// for the demo athlete, not copy written by hand: this test rebuilds every shown number and
// label from the app's own data, engine and templates and compares it with landing.html.
import { describe, expect, it } from 'vitest';
import landingHtml from './landing.html?raw';
import programSrc from '../pages/Program.tsx?raw';
import { drillsForDeficit } from '../data/drills';
import { JUMP_TESTS } from '../data/jumpTests';
import { collectDeficitMetrics, runDeficitAnalysis } from '../lib/deficitEngine';
import { cmToInches, e1RM, formatInches } from '../lib/formulas';
import { demoAthlete, demoProgram, demoSessions, demoWorkouts } from '../lib/seed';
import { MetricKeys } from '../lib/types';

// landing.html is typeset: decode entities and fold typographic dashes/quotes so the app's
// plain strings compare equal to what the page shows.
const decode = (s: string): string =>
  s
    .replace(/&mdash;/g, '\u2014')
    .replace(/&ndash;/g, '\u2013')
    .replace(/&middot;/g, '\u00b7')
    .replace(/&times;/g, '\u00d7')
    .replace(/&ldquo;/g, '\u201c')
    .replace(/&rdquo;/g, '\u201d')
    .replace(/&rsquo;/g, '\u2019')
    .replace(/&amp;/g, '&');
const fold = (s: string): string =>
  decode(s)
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2019/g, "'")
    .replace(/\s+/g, ' ');
const page = fold(landingHtml);
const has = (needle: string): void => {
  expect(page, `landing.html should show: ${needle}`).toContain(fold(needle));
};

const analysis = runDeficitAnalysis(collectDeficitMetrics(demoSessions, demoAthlete));

describe('landing page mocks match the demo athlete data', () => {
  it('shows the primary limiter, evidence and intervention the engine returns', () => {
    const primary = analysis.primary;
    expect(primary).not.toBeNull();
    expect(primary!.title).toBe('Reactive / stiffness deficit');
    has(primary!.title);
    has(primary!.evidence);
    has(primary!.intervention);
    has(`Confidence ${primary!.confidence}%`);
  });

  it('shows the secondary flag with its real confidence', () => {
    const secondary = analysis.secondary[0];
    expect(secondary?.title).toBe('Arm-swing deficit');
    has(secondary.title);
    has(`(${secondary.confidence}%)`);
  });

  it('lists the real reactive drills verbatim, in the drill library order', () => {
    const drills = drillsForDeficit(analysis.primary!.id);
    expect(drills.map((d) => d.name)).toEqual(['Pogo hops', 'Hurdle hops', 'Depth jump', 'Single-leg hop']);
    const block = page.match(/<span class="t-small muted">Drills<\/span>\s*<ul class="apex-drills">([\s\S]*?)<\/ul>/);
    expect(block).not.toBeNull();
    const items = [...block![1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) =>
      m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(),
    );
    expect(items).toEqual(drills.slice(0, 3).map((d) => fold(`${d.name} — ${d.prescription}`)));
  });

  it('lists all eight tests with their app name, primary metric and protocol length', () => {
    expect(JUMP_TESTS).toHaveLength(8);
    const rows = [...page.matchAll(/<li[^>]*><b>([^<]+)<\/b><span>([^<]+)<\/span><time>([^<]+)<\/time><\/li>/g)].map(
      (m) => `${m[1]} | ${m[2]} | ${m[3]}`,
    );
    expect(rows).toEqual(JUMP_TESTS.map((t) => `${t.name} | ${t.primaryMetric} | ${t.protocolSteps.length} steps`));
  });

  it('shows the jump results and derived metrics from the demo sessions', () => {
    const cmj = demoSessions.find((s) => s.testId === 'cmj')!;
    const abalakov = demoSessions.find((s) => s.testId === 'abalakov')!;
    const dj = demoSessions.find((s) => s.testId === 'dj')!;
    const cmjHeight = cmj.metrics[MetricKeys.jumpHeightCm]!;
    has(`${cmjHeight.toFixed(1)} cm`);
    has(formatInches(cmToInches(cmjHeight)));
    has(`${abalakov.metrics[MetricKeys.jumpHeightCm]!.toFixed(1)} cm`);
    has(`RSI ${dj.metrics[MetricKeys.rsi]!.toFixed(2)}`);
    has(`peak power ${cmj.metrics[MetricKeys.peakPowerW]!.toLocaleString('en-US')} W`);
    has(`RSI-mod ${cmj.metrics[MetricKeys.rsiMod]!.toFixed(2)}`);
    const armSwing = abalakov.metrics[MetricKeys.jumpHeightCm]! - cmjHeight;
    has(`+${armSwing.toFixed(1)} cm`);
  });

  it('shows the program title the generator builds for the demo settings', () => {
    expect(demoProgram.title).toBe('Volleyball jump block · 6 weeks · 4 days/week');
    expect(demoProgram.weeks).toHaveLength(6);
    has(demoProgram.title);
    for (const label of ['Days per week', 'Equipment', 'Block length', 'Bodyweight', 'Basic gym', 'Full gym']) {
      expect(programSrc, `Program.tsx should use the label "${label}"`).toContain(label);
      has(label);
    }
  });

  it('shows the gym PR tiles and readiness values computed from the demo workouts', () => {
    const num = (s?: string): number | null => {
      const m = (s ?? '').match(/\d+(\.\d+)?/);
      return m ? Number(m[0]) : null;
    };
    let heaviest = 0;
    let heaviestName = '';
    let mostReps = 0;
    let mostRepsName = '';
    let bestE1rm = 0;
    let bestE1rmName = '';
    for (const w of demoWorkouts) {
      for (const b of w.blocks) {
        const wt = num(b.load);
        const reps = num(b.reps);
        if (wt !== null && wt > heaviest) {
          heaviest = wt;
          heaviestName = b.name;
        }
        if (reps !== null && reps > mostReps) {
          mostReps = reps;
          mostRepsName = b.name;
        }
        if (wt !== null && reps !== null && wt > 0 && reps > 0) {
          const e = e1RM(wt, reps);
          if (e > bestE1rm) {
            bestE1rm = e;
            bestE1rmName = b.name;
          }
        }
      }
    }
    const jumps = demoSessions.map((s) => s.metrics[MetricKeys.jumpHeightCm]).filter((v): v is number => v !== undefined);
    const rsis = demoSessions.map((s) => s.metrics[MetricKeys.rsi]).filter((v): v is number => v !== undefined);
    const highestJump = Math.max(...jumps);
    const bestRsi = Math.max(...rsis);

    has(`<span>Heaviest lift</span><b>${heaviest} kg</b><em>${heaviestName}</em>`);
    has(`<span>Most reps</span><b>${mostReps}</b><em>${mostRepsName}</em>`);
    has(`<span>Best e1RM</span><b>${Math.round(bestE1rm)} kg</b><em>${bestE1rmName}</em>`);
    has(`<span>Best jump / RSI</span><b>${highestJump.toFixed(1)} cm · ${bestRsi.toFixed(2)}</b>`);
    has(`Recent workouts (${demoWorkouts.length})`);
    for (const w of demoWorkouts) {
      has(`${w.title} · readiness ${w.readiness}/5`);
    }
  });

  it('no longer shows numbers invented for the old hand-written mocks', () => {
    for (const old of ['41.2', '1.94', '4,120', 'Score 78', '7 of 10']) {
      expect(page, `stale mock value: ${old}`).not.toContain(old);
    }
  });
});
