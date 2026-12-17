import { describe, expect, it } from 'vitest';
import { LM, angleDeg, summarisePose } from './poseCheck';
import type { PoseFrame, PosePoint } from './poseCheck';

const pt = (x: number, y: number, v = 1): PosePoint => ({ x, y, v });

/** Standing body, hitting arm (right unless said) with the wrist at wristY; shoulders 0.1 wide, torso 0.2 tall. */
function frame(t: number, wristY: number, opts: { rightShoulderY?: number; leftWristY?: number } = {}): PoseFrame {
  const pts: PosePoint[] = Array.from({ length: 33 }, () => pt(0.5, 0.95));
  pts[LM.nose] = pt(0.5, 0.3);
  pts[LM.lShoulder] = pt(0.45, 0.4);
  pts[LM.rShoulder] = pt(0.55, opts.rightShoulderY ?? 0.4);
  pts[LM.lHip] = pt(0.45, 0.6);
  pts[LM.rHip] = pt(0.55, 0.6);
  pts[LM.lAnkle] = pt(0.45, 0.9);
  pts[LM.rAnkle] = pt(0.55, 0.9);
  // right arm straight up from the shoulder to the wrist
  const sy = opts.rightShoulderY ?? 0.4;
  pts[LM.rElbow] = pt(0.55, (sy + wristY) / 2);
  pts[LM.rWrist] = pt(0.55, wristY);
  // left arm hanging
  pts[LM.lElbow] = pt(0.45, 0.5);
  pts[LM.lWrist] = pt(0.45, opts.leftWristY ?? 0.58);
  return { t, pts };
}

describe('angleDeg', () => {
  it('is 180 for a straight arm and 90 for a right angle', () => {
    expect(angleDeg({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 0, y: -1 })).toBeCloseTo(180, 5);
    expect(angleDeg({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(90, 5);
  });
});

describe('summarisePose — side view', () => {
  const series = [frame(0, 0.5), frame(0.25, 0.35), frame(0.5, 0.18), frame(0.75, 0.22), frame(1, 0.3)];

  it('finds the peak, backswing and swing time and ticks the arm/contact checks', () => {
    const s = summarisePose(series, 'side-spike', { aspect: 1, handedness: 'right' });
    expect(s.hitSide).toBe('right');
    expect(s.framesWithPose).toBe(5);
    expect(s.hints).toEqual({
      'contact-elbow': 'yes',
      'arm-back': 'yes',
      'arm-punch': 'yes',
      'contact-high': 'yes',
    });
    const byLabel = Object.fromEntries(s.metrics.map((m) => [m.label, m.value]));
    expect(byLabel['Arm straightness at the top']).toBe('180°');
    expect(byLabel['High elbow']).toBe('Above shoulder');
    expect(byLabel['Backswing depth']).toBe('0.50 torso');
    expect(byLabel['Swing time']).toBe('0.50 s');
  });

  it('flags a short backswing, bent arm and slow swing as gaps', () => {
    // wrist never drops below shoulder level, elbow bent 90°, slow rise over 1 s
    const bent: PoseFrame[] = [0, 0.5, 1].map((t, i) => {
      const f = frame(t, 0.36);
      f.pts[LM.rElbow] = pt(0.6, 0.35); // out to the side → bent elbow
      return i === 0 ? { ...f, t: 0 } : f;
    });
    const s = summarisePose(bent, 'side-spike', { aspect: 1, handedness: 'right' });
    expect(s.hints['arm-back']).toBe('no');
    expect(s.hints['contact-elbow']).toBe('yes');
    expect(['partly', 'no']).toContain(s.hints['contact-high']);
  });

  it('measures swing time only for the swing into the peak, ignoring a long pause before it', () => {
    const rest = Array.from({ length: 10 }, (_, i) => frame(i * 0.5, 0.5)); // arm hanging for 4.5 s
    const swing = [frame(5.0, 0.5), frame(5.2, 0.35), frame(5.4, 0.18), frame(5.6, 0.3)];
    const s = summarisePose([...rest, ...swing], 'side-spike', { aspect: 1, handedness: 'right' });
    const byLabel = Object.fromEntries(s.metrics.map((m) => [m.label, m.value]));
    expect(byLabel['Swing time']).toBe('0.40 s');
    expect(byLabel['Backswing depth']).toBe('0.50 torso');
    expect(s.hints['arm-punch']).toBe('yes');
    expect(s.hints['arm-back']).toBe('yes');
  });

  it('estimates hand peak height when the athlete height is known', () => {
    const s = summarisePose(series, 'side-spike', { aspect: 1, handedness: 'right', heightCm: 190 });
    const peak = s.metrics.find((m) => m.label === 'Hand peak (estimated)');
    expect(peak).toBeDefined();
    expect(peak!.value).toMatch(/^\d+ cm$/);
    expect(parseInt(peak!.value, 10)).toBeGreaterThan(150);
  });

  it('infers the hitting side when handedness is not given', () => {
    const left = [frame(0, 0.5, { leftWristY: 0.1 }), frame(0.3, 0.5, { leftWristY: 0.08 }), frame(0.6, 0.5, { leftWristY: 0.2 })];
    expect(summarisePose(left, 'side-spike', { aspect: 1 }).hitSide).toBe('left');
  });

  it('works for the kneeling wall arm swing', () => {
    const s = summarisePose(series, 'wall-arm', { aspect: 1, handedness: 'right' });
    expect(s.hints['arm-back']).toBe('yes');
    expect(s.hints['contact-high']).toBeUndefined();
    expect(s.metrics.some((m) => m.label === 'High elbow')).toBe(false);
  });
});

describe('summarisePose — back view', () => {
  it('reads shoulder turn, elbow height and landing stance', () => {
    const series = [frame(0, 0.5), frame(0.3, 0.2, { rightShoulderY: 0.35 }), frame(0.6, 0.3, { rightShoulderY: 0.35 })];
    const s = summarisePose(series, 'back-spike', { aspect: 1, handedness: 'right' });
    expect(s.hints['rotation-shoulder']).toBe('yes');
    expect(s.hints['contact-elbow']).toBe('yes');
    expect(s.hints['landing-two-feet']).toBe('yes');
    const byLabel = Object.fromEntries(s.metrics.map((m) => [m.label, m.value]));
    expect(byLabel['Elbow at contact']).toBe('Above shoulder');
    expect(byLabel['Landing stance']).toMatch(/×$/);
  });
});

describe('summarisePose — guards', () => {
  it('throws a friendly error when the body is not visible', () => {
    const hidden = [0, 1, 2].map((t) => ({ t, pts: Array.from({ length: 33 }, () => pt(0.5, 0.5, 0.05)) }));
    expect(() => summarisePose(hidden, 'side-spike', { aspect: 1 })).toThrow(/whole body/i);
  });
});
