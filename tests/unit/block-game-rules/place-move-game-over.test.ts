import { applyMove, applyPlacement, getShape, type GameState } from '@local/block-game';
import { describe, expect, it } from 'vitest';
import { cellsFromRows, CHECKERBOARD_ROWS } from '../../../packages/block-game/src/test-support.js';

function state(overrides: Partial<GameState> = {}): GameState {
  return {
    cells: Array.from({ length: 100 }, () => null),
    slots: ['single', 'square-2', 'line-3-horizontal'],
    score: 0,
    streak: 0,
    linesCleared: 0,
    shapesPlaced: 0,
    randomState: 12345,
    ...overrides,
  };
}

function canPlaceWholeHand(stateToCheck: GameState, slots: readonly number[]): boolean {
  const [slotIndex, ...remainingSlots] = slots;
  if (slotIndex === undefined) {
    return true;
  }
  for (let topRow = 0; topRow < 10; topRow += 1) {
    for (let leftColumn = 0; leftColumn < 10; leftColumn += 1) {
      const placed = applyPlacement(stateToCheck, slotIndex, topRow, leftColumn);
      if (placed.accepted && canPlaceWholeHand(placed.state, remainingSlots)) {
        return true;
      }
    }
  }
  return false;
}

function expectRefusedWithoutChange(
  stateToTry: GameState,
  slotIndex: number,
  topRow: number,
  leftColumn: number,
  reason: string,
): void {
  const before = structuredClone(stateToTry);
  expect(applyPlacement(stateToTry, slotIndex, topRow, leftColumn)).toEqual({
    accepted: false,
    reason,
  });
  expect(stateToTry).toEqual(before);
}

describe('place-shape', () => {
  it('place-shape_places_only_its_cells_and_keeps_the_other_shapes', () => {
    const result = applyPlacement(state(), 0, 4, 3);
    expect(result.accepted).toBe(true);
    if (!result.accepted) {
      return;
    }
    expect(result.state.cells[43]).toBe(getShape('single').colour);
    expect(result.state.cells.filter((cell) => cell !== null)).toHaveLength(1);
    expect(result.state.slots).toEqual([null, 'square-2', 'line-3-horizontal']);
    expect(result.state.score).toBe(1);
    expect(result.state.shapesPlaced).toBe(1);
    expect(result.placedCellIndexes).toEqual([43]);

    const square = applyPlacement(
      state({ slots: ['square-2', 'single', 'line-3-horizontal'] }),
      0,
      0,
      0,
    );
    expect(square.accepted).toBe(true);
    if (square.accepted) {
      expect(square.state.cells.filter((cell) => cell !== null)).toHaveLength(4);
      expect(square.state.score).toBe(4);
    }
  });

  it('place-shape_deals_a_new_hand_after_the_third_shape_and_refuses_bad_placements', () => {
    const lastShape = state({ slots: [null, null, 'single'], shapesPlaced: 2 });
    const after = applyPlacement(lastShape, 2, 0, 0);
    expect(after.accepted).toBe(true);
    if (after.accepted) {
      expect(after.state.slots.every((shapeId) => shapeId !== null)).toBe(true);
      expect(after.state.shapesPlaced).toBe(3);
      expect(after.state.randomState).not.toBe(lastShape.randomState);
      expect(canPlaceWholeHand(after.state, [0, 1, 2])).toBe(true);
    }

    expectRefusedWithoutChange(state(), 3, 0, 0, 'slot-out-of-range');
    expectRefusedWithoutChange(
      state({ slots: [null, 'square-2', 'line-3-horizontal'] }),
      0,
      0,
      0,
      'slot-empty',
    );
    expectRefusedWithoutChange(state(), 0, 10, 0, 'out-of-bounds');
    expectRefusedWithoutChange(
      state({
        cells: cellsFromRows(['0.........'].concat(Array.from({ length: 9 }, () => '..........'))),
      }),
      0,
      0,
      0,
      'cell-occupied',
    );
    expectRefusedWithoutChange(
      state({ cells: cellsFromRows(CHECKERBOARD_ROWS), slots: ['square-2', null, null] }),
      0,
      0,
      0,
      'game-over',
    );
  });
});

describe('move', () => {
  it('move_applies_a_placement_or_returns_the_refusal_reason', () => {
    expect(
      applyMove(state(), { type: 'place-shape', slotIndex: 0, topRow: 0, leftColumn: 0 }),
    ).toMatchObject({ accepted: true, state: { shapesPlaced: 1 } });
    expect(
      applyMove(state(), { type: 'place-shape', slotIndex: 7, topRow: 0, leftColumn: 0 }),
    ).toEqual({ accepted: false, reason: 'slot-out-of-range' });
  });
});
