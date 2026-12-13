export const DIFFICULTY_IDS = ['easy', 'normal', 'hard'] as const;
export type DifficultyId = (typeof DIFFICULTY_IDS)[number];

export type HintAllowance = number | 'unlimited';

export interface DifficultyPreset {
  readonly addNumbersUsesPerStage: number;
  readonly hintsPerStage: HintAllowance;
  readonly startingOpenPairsRange: { readonly min: number; readonly max: number };
  readonly startingBoardChainChance: number;
}

export const DIFFICULTY_PRESETS: Readonly<Record<DifficultyId, DifficultyPreset>> = {
  easy: {
    addNumbersUsesPerStage: 8,
    hintsPerStage: 'unlimited',
    startingOpenPairsRange: { min: 5, max: 6 },
    startingBoardChainChance: 0.92,
  },
  normal: {
    addNumbersUsesPerStage: 5,
    hintsPerStage: 3,
    startingOpenPairsRange: { min: 3, max: 4 },
    startingBoardChainChance: 0.97,
  },
  hard: {
    addNumbersUsesPerStage: 3,
    hintsPerStage: 0,
    startingOpenPairsRange: { min: 1, max: 2 },
    startingBoardChainChance: 1,
  },
};

export function isDifficultyId(value: unknown): value is DifficultyId {
  return DIFFICULTY_IDS.some((difficultyId) => difficultyId === value);
}
