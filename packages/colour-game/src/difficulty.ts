import type { ColourId } from './colour-set.js';

export type DifficultyId = 'easy' | 'normal' | 'hard';

export interface DifficultyPreset {
  readonly colours: readonly ColourId[];
}

export const DIFFICULTY_IDS: readonly DifficultyId[] = ['easy', 'normal', 'hard'];

export const DIFFICULTY_PRESETS = {
  easy: { colours: ['red', 'blue', 'green'] },
  normal: { colours: ['red', 'blue', 'green', 'yellow'] },
  hard: { colours: ['red', 'blue', 'green', 'yellow', 'purple'] },
} as const satisfies Readonly<Record<DifficultyId, DifficultyPreset>>;

export function isDifficultyId(value: unknown): value is DifficultyId {
  return typeof value === 'string' && Object.hasOwn(DIFFICULTY_PRESETS, value);
}
