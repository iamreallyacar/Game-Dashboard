import type { BoardPosition } from '../board-position.js';

export interface MatchEffect {
  readonly id: number;
  readonly firstCell: BoardPosition;
  readonly secondCell: BoardPosition;
  readonly pointsEarned: number;
  readonly cheerWords: string | null;
}
