import type { RandomState } from '@local/seeded-random';

export const COLOUR_GAME_ID = 'colour-game';

export type ColourId = 'red' | 'blue' | 'green' | 'yellow' | 'purple';

export interface ColourDefinition {
  readonly id: ColourId;
  readonly name: string;
  readonly symbol: string;
  readonly symbolLabel: string;
}

export const COLOUR_DEFINITIONS = {
  red: { id: 'red', name: 'Red', symbol: '●', symbolLabel: 'filled circle' },
  blue: { id: 'blue', name: 'Blue', symbol: '▲', symbolLabel: 'filled triangle' },
  green: { id: 'green', name: 'Green', symbol: '■', symbolLabel: 'filled square' },
  yellow: { id: 'yellow', name: 'Yellow', symbol: '★', symbolLabel: 'filled star' },
  purple: { id: 'purple', name: 'Purple', symbol: '◆', symbolLabel: 'filled diamond' },
} as const satisfies Readonly<Record<ColourId, ColourDefinition>>;

export function isColourId(value: unknown): value is ColourId {
  return typeof value === 'string' && Object.hasOwn(COLOUR_DEFINITIONS, value);
}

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

export interface GameState {
  readonly cells: readonly (ColourId | null)[];
  readonly score: number;
  readonly tilesLeft: number;
  readonly difficulty: DifficultyId;
  readonly randomState: RandomState;
}
