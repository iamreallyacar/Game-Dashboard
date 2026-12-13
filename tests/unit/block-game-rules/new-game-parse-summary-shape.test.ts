import {
  applyPlacement,
  createGame,
  getShape,
  GAME_STATE_UPGRADES,
  isGameOver,
  parseGameState,
  parseSummaryDetails,
  summarizeGame,
  SUMMARY_DETAILS_UPGRADES,
  type BlockShape,
  type GameState,
  type ShapeId,
} from '@local/block-game';
import { describe, expect, it } from 'vitest';
import { SHAPE_IDS } from '../../../packages/block-game/src/shape-catalogue.js';
import { cellsFromRows, CHECKERBOARD_ROWS } from '../../../packages/block-game/src/test-support.js';

function validState(overrides: Partial<GameState> = {}): GameState {
  return {
    cells: cellsFromRows(CHECKERBOARD_ROWS),
    slots: ['single', 'square-2', 'line-3-horizontal'],
    score: 0,
    streak: 0,
    linesCleared: 0,
    shapesPlaced: 0,
    randomState: 12345,
    ...overrides,
  };
}

function canPlaceWholeHand(state: GameState, slots: readonly number[]): boolean {
  const [slotIndex, ...remainingSlots] = slots;
  if (slotIndex === undefined) {
    return true;
  }
  for (let topRow = 0; topRow < 10; topRow += 1) {
    for (let leftColumn = 0; leftColumn < 10; leftColumn += 1) {
      const placed = applyPlacement(state, slotIndex, topRow, leftColumn);
      if (placed.accepted && canPlaceWholeHand(placed.state, remainingSlots)) {
        return true;
      }
    }
  }
  return false;
}

describe('new-game', () => {
  it('new-game_creates_an_empty_board_with_a_fair_first_hand_from_the_seed', () => {
    const game = createGame({ seed: 12345 });
    expect(game.cells).toEqual(Array.from({ length: 100 }, () => null));
    expect(game).toMatchObject({ score: 0, streak: 0, linesCleared: 0, shapesPlaced: 0 });
    expect(game.slots.filter((slot) => slot !== null)).toHaveLength(3);
    for (const shapeId of game.slots) {
      expect(shapeId).not.toBeNull();
      if (shapeId !== null) {
        expect(SHAPE_IDS).toContain(shapeId);
      }
    }
    expect(canPlaceWholeHand(game, [0, 1, 2])).toBe(true);
    expect(createGame({ seed: 12345 })).toEqual(game);
  });
});

describe('parse-game-state', () => {
  it('parse-game-state_accepts_a_valid_saved_state', () => {
    expect(parseGameState(validState())).toEqual(validState());
  });

  it('parse-game-state_rejects_every_invalid_stored_value', () => {
    const fullRow = Array.from({ length: 100 }, (_, index) => (index < 10 ? 0 : null));
    const invalidValues: unknown[] = [
      { ...validState(), extra: true },
      { ...validState(), cells: [null] },
      { ...validState(), cells: Array.from({ length: 100 }, () => 8) },
      { ...validState(), cells: fullRow },
      { ...validState(), slots: ['single', 'nope', 'square-2'] },
      { ...validState(), slots: [null, null, null] },
      { ...validState(), slots: ['single', null, 'square-2'] },
      { ...validState(), score: -1 },
      { ...validState(), streak: 1, shapesPlaced: 0 },
      { ...validState(), randomState: 4294967296 },
      null,
    ];
    for (const value of invalidValues) {
      expect(() => parseGameState(value), JSON.stringify(value)).toThrow();
    }
  });
});

describe('summary', () => {
  it('summary_returns_score_standard_category_and_lines_cleared', () => {
    expect(summarizeGame(validState({ score: 420, linesCleared: 17 }))).toEqual({
      score: 420,
      category: 'standard',
      details: { linesCleared: 17 },
    });
    expect(parseSummaryDetails({ linesCleared: 17 })).toEqual({ linesCleared: 17 });
    for (const details of [
      { linesCleared: 17, extra: true },
      { linesCleared: -1 },
      { linesCleared: 1.5 },
    ]) {
      expect(() => parseSummaryDetails(details), JSON.stringify(details)).toThrow();
    }
  });
});

describe('shape-catalogue', () => {
  it('shape-catalogue_returns_a_known_shape_and_throws_for_an_unknown_id', () => {
    const single: BlockShape = getShape('single');
    expect(single).toMatchObject({
      id: 'single',
      height: 1,
      width: 1,
      cells: [{ rowOffset: 0, columnOffset: 0 }],
    });
    expect(single.startingWeight).toBeGreaterThan(0);
    expect(single.lateWeight).toBeGreaterThan(0);
    expect(typeof single.colour).toBe('number');
    expect(new Set(SHAPE_IDS).size).toBe(SHAPE_IDS.length);
    for (const shapeId of SHAPE_IDS) {
      const shape = getShape(shapeId);
      expect(shape.id).toBe(shapeId);
      expect(shape.width).toBeGreaterThanOrEqual(1);
      expect(shape.width).toBeLessThanOrEqual(5);
      expect(shape.height).toBeGreaterThanOrEqual(1);
      expect(shape.height).toBeLessThanOrEqual(5);
      const cellKeys = shape.cells.map(
        (cell) => `${String(cell.rowOffset)},${String(cell.columnOffset)}`,
      );
      expect(new Set(cellKeys).size).toBe(shape.cells.length);
      expect(Math.max(...shape.cells.map((cell) => cell.rowOffset)) + 1).toBe(shape.height);
      expect(Math.max(...shape.cells.map((cell) => cell.columnOffset)) + 1).toBe(shape.width);
    }
    expect(() => getShape('not-a-shape' as ShapeId)).toThrow(RangeError);
  });
});

describe('stored-format-upgrades', () => {
  it('stored-format-upgrades_keeps_format_version_one_current', () => {
    expect(GAME_STATE_UPGRADES).toEqual([]);
    expect(SUMMARY_DETAILS_UPGRADES).toEqual([]);
  });
});

describe('game-over', () => {
  it('game-over_skips_empty_slots_and_reports_whether_any_shape_fits', () => {
    const emptyBoard = { cells: cellsFromRows(Array.from({ length: 10 }, () => '..........')) };
    expect(isGameOver({ ...emptyBoard, slots: [null, 'single', null] })).toBe(false);
    expect(
      isGameOver({ cells: cellsFromRows(CHECKERBOARD_ROWS), slots: ['square-2', null, null] }),
    ).toBe(true);
  });
});
