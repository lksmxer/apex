// Seeded exercise library (~40) for the gym tracker.

export type ExerciseCategory = 'strength' | 'plyometric' | 'sprint' | 'skill' | 'conditioning';

export type ProgressionType = 'linear' | 'double' | 'repeat';

export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  equipment: string;
  primaryMuscles: string[];
  progressionType: ProgressionType;
}

const e = (
  name: string,
  category: ExerciseCategory,
  equipment: string,
  primaryMuscles: string[],
  progressionType: ProgressionType = 'double',
): Exercise => ({
  id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  name,
  category,
  equipment,
  primaryMuscles,
  progressionType,
});

export const EXERCISES: Exercise[] = [
  // Strength — lower
  e('Back squat', 'strength', 'barbell', ['quads', 'glutes'], 'double'),
  e('Front squat', 'strength', 'barbell', ['quads', 'core'], 'double'),
  e('Trap-bar deadlift', 'strength', 'barbell', ['glutes', 'hamstrings', 'quads'], 'linear'),
  e('Romanian deadlift', 'strength', 'barbell', ['hamstrings', 'glutes'], 'double'),
  e('Split squat', 'strength', 'dumbbell', ['quads', 'glutes'], 'double'),
  e('Bulgarian split squat', 'strength', 'dumbbell', ['quads', 'glutes'], 'double'),
  e('Hip thrust', 'strength', 'barbell', ['glutes'], 'linear'),
  e('Calf raise', 'strength', 'machine', ['calves'], 'double'),
  e('Single-leg RDL', 'strength', 'dumbbell', ['hamstrings', 'glutes'], 'double'),
  e('Goblet squat', 'strength', 'dumbbell', ['quads', 'glutes'], 'double'),
  e('Leg press', 'strength', 'machine', ['quads', 'glutes'], 'double'),
  e('Nordic hamstring curl', 'strength', 'other', ['hamstrings'], 'repeat'),
  e('Lunge', 'strength', 'dumbbell', ['quads', 'glutes'], 'double'),
  e('Step-up', 'strength', 'dumbbell', ['quads', 'glutes'], 'double'),
  // Strength — upper
  e('Overhead press', 'strength', 'barbell', ['shoulders', 'triceps'], 'double'),
  e('Pull-up', 'strength', 'other', ['lats', 'biceps'], 'repeat'),
  e('Bench press', 'strength', 'barbell', ['chest', 'triceps'], 'double'),
  e('Bent-over row', 'strength', 'barbell', ['lats', 'upper back'], 'double'),
  // Strength — core
  e('Plank', 'strength', 'bodyweight', ['core'], 'repeat'),
  e('Dead bug', 'strength', 'bodyweight', ['core'], 'repeat'),
  e('Pallof press', 'strength', 'band', ['core'], 'double'),
  // Plyometric
  e('Countermovement jump', 'plyometric', 'bodyweight', ['quads', 'glutes'], 'repeat'),
  e('Squat jump', 'plyometric', 'bodyweight', ['quads', 'glutes'], 'repeat'),
  e('Pogo hop', 'plyometric', 'bodyweight', ['calves', 'quads'], 'repeat'),
  e('Depth jump', 'plyometric', 'box', ['quads', 'glutes'], 'repeat'),
  e('Hurdle hop', 'plyometric', 'other', ['quads', 'calves'], 'repeat'),
  e('Single-leg hop', 'plyometric', 'bodyweight', ['quads', 'calves'], 'repeat'),
  e('Approach jump', 'plyometric', 'bodyweight', ['quads', 'glutes'], 'repeat'),
  e('Broad jump', 'plyometric', 'bodyweight', ['quads', 'glutes'], 'repeat'),
  e('Trap-bar jump', 'plyometric', 'barbell', ['quads', 'glutes'], 'repeat'),
  // Throws / upper plyo
  e('Med-ball overhead throw', 'plyometric', 'med-ball', ['shoulders', 'core'], 'repeat'),
  e('Med-ball rotational throw', 'plyometric', 'med-ball', ['core', 'shoulders'], 'repeat'),
  e('Med-ball slam', 'plyometric', 'med-ball', ['core', 'shoulders'], 'repeat'),
  // Sprint
  e('Sprint (20 m)', 'sprint', 'bodyweight', ['hamstrings', 'quads'], 'repeat'),
  e('Tempo run (60–100 m)', 'sprint', 'bodyweight', ['hamstrings', 'quads'], 'repeat'),
  // Skill
  e('Bow-and-arrow arm-swing drill', 'skill', 'bodyweight', ['shoulders'], 'repeat'),
  e('Wall spike', 'skill', 'med-ball', ['shoulders', 'core'], 'repeat'),
  e('Approach rhythm drill', 'skill', 'bodyweight', ['quads', 'glutes'], 'repeat'),
  // Conditioning
  e('Repeated hops', 'conditioning', 'bodyweight', ['calves', 'quads'], 'repeat'),
  e('Jump circuit (submax)', 'conditioning', 'bodyweight', ['quads', 'calves'], 'repeat'),
  e('Conditioning finisher', 'conditioning', 'bodyweight', ['full body'], 'repeat'),
];

export const CATEGORY_LABELS: Record<ExerciseCategory, string> = {
  strength: 'Strength',
  plyometric: 'Plyometric',
  sprint: 'Sprint',
  skill: 'Skill',
  conditioning: 'Conditioning',
};
