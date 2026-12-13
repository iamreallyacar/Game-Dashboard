import type { GameState } from './game-state.js';
import { applyPlacement, type PlacementRefusal } from './place-shape.js';

export interface BlockGameMove {
  readonly type: 'place-shape';
  readonly slotIndex: number;
  readonly topRow: number;
  readonly leftColumn: number;
}

export type MoveRefusal = PlacementRefusal;

export type MoveResult =
  | { readonly accepted: true; readonly state: GameState }
  | { readonly accepted: false; readonly reason: MoveRefusal };

export function applyMove(state: GameState, move: BlockGameMove): MoveResult {
  return applyPlacement(state, move.slotIndex, move.topRow, move.leftColumn);
}
