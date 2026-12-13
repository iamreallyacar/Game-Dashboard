import {
  findTileGroup,
  groupPoints,
  type CellIndex,
  type ColourGameMove,
  type GameState,
  type TileGroup,
} from '@local/colour-game';
import type { BoardPosition } from '../board-position.js';

export interface PopEffect {
  readonly id: number;
  readonly poppedCells: readonly BoardPosition[];
  readonly pointsAt: BoardPosition;
  readonly pointsEarned: number;
  readonly clearBonus: number;
  readonly cheerWords: string | null;
  readonly curseWords?: string | null;
}

export type SelectionOutcome =
  | { readonly kind: 'cleared' }
  | { readonly kind: 'highlighted'; readonly group: TileGroup; readonly points: number }
  | {
      readonly kind: 'popped';
      readonly group: TileGroup;
      readonly points: number;
      readonly move: ColourGameMove;
    }
  | { readonly kind: 'refused'; readonly reason: 'isolated-tile'; readonly index: CellIndex };

export function selectTile(
  state: GameState,
  selectedGroup: readonly CellIndex[] | null,
  index: CellIndex,
): SelectionOutcome {
  const group = findTileGroup(state.cells, index);
  if (group === null) {
    return { kind: 'cleared' };
  }
  if (group.indexes.length < 2) {
    return { kind: 'refused', reason: 'isolated-tile', index };
  }

  const points = groupPoints(group.indexes.length);
  if (selectedGroup?.includes(index) === true) {
    return { kind: 'popped', group, points, move: { type: 'pop', index } };
  }
  return { kind: 'highlighted', group, points };
}
