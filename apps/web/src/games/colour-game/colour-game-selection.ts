import {
  findTileGroup,
  groupPoints,
  type CellIndex,
  type ColourGameMove,
  type GameState,
  type TileGroup,
} from '@local/colour-game';

/** What one tile selection did to the pending group. */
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

/** Turns one tile selection into a highlight, a pop move, a cleared preview, or a refusal. */
export function selectTile(
  state: GameState,
  selectedGroup: readonly CellIndex[] | null,
  index: CellIndex,
): SelectionOutcome {
  // findTileGroup also rejects an index the board cannot have, so a bad index never pops.
  const group = findTileGroup(state.cells, index);
  if (group === null) {
    return { kind: 'cleared' };
  }
  if (group.indexes.length < 2) {
    return { kind: 'refused', reason: 'isolated-tile', index };
  }

  const points = groupPoints(group.indexes.length);
  if (selectedGroup !== null && selectedGroup.includes(index)) {
    return { kind: 'popped', group, points, move: { type: 'pop', index } };
  }
  return { kind: 'highlighted', group, points };
}