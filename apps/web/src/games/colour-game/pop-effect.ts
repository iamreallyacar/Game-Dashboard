import type { BoardPosition } from '../board-position.js';

export interface PopEffect {
  readonly id: number;
  readonly poppedCells: readonly BoardPosition[];
  readonly pointsAt: BoardPosition;
  readonly pointsEarned: number;
  readonly clearBonus: number;
  readonly cheerWords: string | null;
}
