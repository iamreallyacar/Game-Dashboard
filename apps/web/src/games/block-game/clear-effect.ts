import type { BoardPosition } from '../board-position.js';

/** What the board shows for a moment after lines are cleared. */
export interface ClearEffect {
  /** Tells apart effects that are on screen at the same time. */
  readonly id: number;
  readonly clearedCells: readonly BoardPosition[];
  /** Where the points float up from: the middle of the placed shape. */
  readonly pointsAt: BoardPosition;
  readonly pointsEarned: number;
  /** The Chinese words of the cheer that plays with the clear, or null when no cheer plays. */
  readonly cheerWords: string | null;
}
