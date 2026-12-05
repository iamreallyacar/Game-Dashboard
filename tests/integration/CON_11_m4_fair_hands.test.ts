import { describe, expect, it } from 'vitest';
import { applyPlacement, getShape, type ShapeId, type ShapeSlots } from '@local/block-game';
import { dealHand } from '../../packages/block-game/src/deal-shapes.js';
import { canPlaceWholeHand } from '../../packages/block-game/src/fair-hand.js';
import { makeTestState } from '../../packages/block-game/src/test-support.js';

// SYS-19's crowded board: no full row or column, and the only empty cells are these ten.
const EMPTY_CELLS = new Set([0, 13, 26, 39, 41, 54, 67, 72, 85, 98]);
const CROWDED_CELLS = Array.from({ length: 100 }, (_, index): 0 | null =>
  EMPTY_CELLS.has(index) ? null : 0,
);

describe('CON-11 Block Game Rules to Seeded Random M4', () => {
  it('CON_11_SYS_19_REQ_16_4_a_crowded_board_deals_three_single_cells_and_each_one_can_be_placed', () => {
    const crowdedBoard = { cells: CROWDED_CELLS };
    const dealt = dealHand(45060, 0, crowdedBoard);
    expect(dealt.value).toEqual(['single', 'single', 'single']);
    const hand = dealt.value.filter((shapeId): shapeId is ShapeId => shapeId !== null);
    expect(hand).toHaveLength(3);
    expect(canPlaceWholeHand(crowdedBoard, hand)).toBe(true);
    for (const shapeId of hand) {
      expect(getShape(shapeId).cells).toHaveLength(1);
    }

    const [firstShape, secondShape, thirdShape] = hand;
    if (firstShape === undefined || secondShape === undefined || thirdShape === undefined) {
      throw new Error('The fair hand must hold three shapes');
    }
    const slots: ShapeSlots = [firstShape, secondShape, thirdShape];
    let state = makeTestState({ cells: CROWDED_CELLS, slots });
    for (const [slotIndex, position] of [
      { row: 0, column: 0 },
      { row: 1, column: 3 },
      { row: 2, column: 6 },
    ].entries()) {
      const placed = applyPlacement(state, slotIndex, position.row, position.column);
      expect(placed.accepted).toBe(true);
      if (!placed.accepted) {
        return;
      }
      state = placed.state;
    }
    expect(state.score).toBeGreaterThanOrEqual(3);
    expect(state.shapesPlaced).toBe(3);
    expect(state.slots.every((shapeId) => shapeId !== null)).toBe(true);
  });
});
