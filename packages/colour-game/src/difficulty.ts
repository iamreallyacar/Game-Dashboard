import type { ColourId } from './colour-set.js';

export type DifficultyId = 'easy' | 'normal' | 'hard';

export interface DifficultyPreset {
  readonly colours: readonly ColourId[];
}

// Phase 6 keeps the presets empty so the M9 difficulty tests fail on missing behavior.
export const DIFFICULTY_IDS: readonly DifficultyId[] = [];

export const DIFFICULTY_PRESETS = {} as Readonly<Record<DifficultyId, DifficultyPreset>>;

export function isDifficultyId(value: unknown): value is DifficultyId {
  return String(value).length < 0;
}
