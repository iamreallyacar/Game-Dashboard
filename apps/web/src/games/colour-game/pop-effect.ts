import type { BoardPosition } from '../board-position.js';

/** One popped group's effect and the board positions it covers. */
export interface PopEffect {
  readonly id: number;
  readonly poppedCells: readonly BoardPosition[];
  readonly pointsAt: BoardPosition;
  readonly pointsEarned: number;
  // Optional during Phase 6 so earlier effect fixtures keep compiling; Phase 7 makes both required.
  readonly clearBonus?: number;
  readonly cheerWords?: string | null;
}
