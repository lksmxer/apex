// Spike and jump drill prescriptions, keyed by deficit / dimension.

export interface Drill {
  id: string;
  name: string;
  category: string;
  prescription: string;
}

export const DRILLS: Drill[] = [
  { id: 'bow-arrow', name: 'Bow-and-arrow arm-swing drill', category: 'arm-swing', prescription: '4×5. Arms down at plant, then punch up overhead.' },
  { id: 'wall-spike', name: 'Wall spike', category: 'arm-swing', prescription: '4×6. Reach high, snap through the wrist.' },
  { id: 'med-rot', name: 'Med-ball rotational throw', category: 'arm-swing', prescription: '4×5/side. Rotate through trunk and shoulder.' },
  { id: 'band-pullover', name: 'Band pullover', category: 'arm-swing', prescription: '3×12. Stretch overhead, then pull down fast.' },
  { id: 'pogo', name: 'Pogo hops', category: 'reactive', prescription: '4×10. Stiff ankles, quiet landings.' },
  { id: 'hurdle-hop', name: 'Hurdle hops', category: 'reactive', prescription: '4×5. Rebound, don\u2019t sink.' },
  { id: 'depth-jump', name: 'Depth jump', category: 'reactive', prescription: '4×4 from a 30–40 cm box. Short contact, rebound up.' },
  { id: 'sl-hop', name: 'Single-leg hop', category: 'reactive', prescription: '3×5/side. Stick each landing.' },
  { id: 'approach-4', name: '4-step approach rhythm', category: 'approach', prescription: '5 reps. Accelerate into the plant, clap on the last two steps.' },
  { id: 'penultimate', name: 'Penultimate-step braking drill', category: 'approach', prescription: '5 reps. Long, low braking step into the plant.' },
  { id: 'split-squat', name: 'Split squat', category: 'strength', prescription: '3×6/side. Upright torso, controlled.' },
  { id: 'paused-squat', name: 'Paused squat', category: 'strength', prescription: '4×3–5 with a 2 s pause in the hole.' },
  { id: 'trapbar-deadlift', name: 'Trap-bar deadlift', category: 'strength', prescription: '4×3–5. Explode through the floor.' },
  { id: 'repeated-hops', name: 'Repeated hops', category: 'conditioning', prescription: '6×10 contacts. Keep contact time short.' },
  { id: 'tempo-run', name: 'Tempo runs', category: 'conditioning', prescription: '6×60–100 m at controlled speed.' },
];

export const drillsForDeficit = (deficitId: string): Drill[] => {
  const map: Record<string, string[]> = {
    reactive: ['pogo', 'hurdle-hop', 'depth-jump', 'sl-hop'],
    concentric: ['paused-squat', 'trapbar-deadlift', 'split-squat'],
    'ssc-elastic': ['pogo', 'hurdle-hop', 'depth-jump'],
    unilateral: ['split-squat', 'sl-hop'],
    'bilateral-deficit': ['split-squat', 'sl-hop'],
    approach: ['approach-4', 'penultimate'],
    'approach-speed': ['approach-4'],
    'arm-swing': ['bow-arrow', 'wall-spike', 'med-rot', 'band-pullover'],
    force: ['paused-squat', 'trapbar-deadlift'],
    velocity: ['pogo', 'approach-4'],
    conditioning: ['repeated-hops', 'tempo-run'],
    none: [],
  };
  return (map[deficitId] ?? []).map((id) => DRILLS.find((d) => d.id === id)).filter(Boolean) as Drill[];
};
