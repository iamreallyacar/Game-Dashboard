import type { CellIndex, GameState, ColourGameMove, TileGroup } from '@local/colour-game';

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
  throw new Error(
    `selectTile is not implemented yet for cell ${String(index)} of ${String(state.cells.length)} cells with ${String(selectedGroup?.length ?? 0)} selected`,
  );
}
