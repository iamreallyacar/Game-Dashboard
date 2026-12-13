import type { BoardPosition } from '../board-position.js';

export interface ClearEffect {
  readonly id: number;
  readonly clearedCells: readonly BoardPosition[];
  readonly pointsAt: BoardPosition;
  readonly pointsEarned: number;
  readonly cheerWords: string | null;
}
