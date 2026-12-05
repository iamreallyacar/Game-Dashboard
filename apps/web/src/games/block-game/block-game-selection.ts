import type { BoardGrid, BlockGameMove, ShapeId, ShapeSlots } from '@local/block-game';
import type { BoardPosition } from '../board-position.js';
import type { PlacementPreview } from './placement-preview.js';

/** The slot a player has chosen, with the shape it held when it was chosen. */
export interface SlotSelection {
  readonly slotIndex: number;
  readonly shapeId: ShapeId;
}

/** What activating a slot does: select it, clear the selection, or refuse. */
export type SlotChoice =
  | { readonly kind: 'selected'; readonly selection: SlotSelection }
  | { readonly kind: 'deselected' }
  | { readonly kind: 'refused'; readonly reason: 'slot-empty' | 'slot-out-of-range' };

function notImplemented(behaviour: string, ...inputs: readonly unknown[]): never {
  throw new Error(`${behaviour} is not implemented yet (${String(inputs.length)} inputs)`);
}

/** Turns a slot activation into a new selection, a deselection, or a refusal (SYS-17, SYS-20). */
export function chooseSlot(
  slots: ShapeSlots,
  current: SlotSelection | null,
  slotIndex: number,
): SlotChoice {
  return notImplemented('chooseSlot', slots, current, slotIndex);
}

/** Builds the landing and line-clear preview when the chosen cell is a destination (SYS-20). */
export function previewPlacementForCell(
  board: BoardGrid,
  shapeId: ShapeId,
  position: BoardPosition,
): PlacementPreview {
  return notImplemented('previewPlacementForCell', board, shapeId, position);
}

/** Builds the place-shape move for the selected slot and chosen destination cell (SYS-5, SYS-29). */
export function placementMoveFor(selection: SlotSelection, position: BoardPosition): BlockGameMove {
  return notImplemented('placementMoveFor', selection, position);
}

/** Names a destination cell for assistive technology (SYS-20). */
export function describeDestination(position: BoardPosition): string {
  return notImplemented('describeDestination', position);
}
