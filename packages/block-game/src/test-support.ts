import { isShapeColour, type BoardCell } from './board-cell.js';
import { BOARD_SIZE, type GameState } from './game-state.js';

export function cellsFromRows(rows: readonly string[]): BoardCell[] {
  return rows.flatMap((row) =>
    Array.from(row, (character): BoardCell => {
      if (character === '.') {
        return null;
      }
      const colour = Number(character);
      if (!isShapeColour(colour)) {
        throw new Error(`Test board has an invalid character '${character}'`);
      }
      return colour;
    }),
  );
}

export const CHECKERBOARD_ROWS: readonly string[] = Array.from({ length: BOARD_SIZE }, (_, row) =>
  row % 2 === 0 ? '0.0.0.0.0.' : '.0.0.0.0.0',
);

export function makeTestState(overrides: Partial<GameState> & Pick<GameState, 'cells'>): GameState {
  return {
    slots: ['single', 'square-2', 'line-3-horizontal'],
    score: 0,
    streak: 0,
    linesCleared: 0,
    shapesPlaced: 0,
    randomState: 12345,
    ...overrides,
  };
}
