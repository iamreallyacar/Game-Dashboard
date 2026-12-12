import type { DifficultyId } from '@local/colour-game';

// Phase 6 leaves the labels empty so the M9 category tests fail on missing behavior.
export const COLOUR_DIFFICULTY_LABELS = {} as Readonly<Record<DifficultyId, string>>;
