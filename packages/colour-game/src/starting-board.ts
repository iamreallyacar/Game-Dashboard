import { drawRandomItem, type RandomState } from '@local/seeded-random';
import { BOARD_CELL_COUNT, BOARD_WIDTH } from './board.js';
import type { ColourId } from './colour-set.js';

export interface StartingBoard {
  readonly cells: readonly ColourId[];
  readonly randomState: RandomState;
}

function drawBoard(randomState: RandomState, colours: readonly ColourId[]): StartingBoard {
  const cells: ColourId[] = [];
  let currentState = randomState;
  for (let drawn = 0; drawn < BOARD_CELL_COUNT; drawn += 1) {
    const draw = drawRandomItem(currentState, colours);
    cells.push(draw.value);
    currentState = draw.randomState;
  }
  return { cells, randomState: currentState };
}

/** A starting board must offer a legal first pop, so a board without a side-touching group is redrawn. */
function hasSideTouchingGroup(cells: readonly ColourId[]): boolean {
  return cells.some((colour, index) => {
    const hasRightNeighbour = index % BOARD_WIDTH < BOARD_WIDTH - 1;
    const hasLowerNeighbour = index + BOARD_WIDTH < cells.length;
    return (
      (hasRightNeighbour && cells[index + 1] === colour) ||
      (hasLowerNeighbour && cells[index + BOARD_WIDTH] === colour)
    );
  });
}

export function fillStartingBoard(
  colours: readonly ColourId[],
  randomState: RandomState,
): StartingBoard {
  let board = drawBoard(randomState, colours);
  while (!hasSideTouchingGroup(board.cells)) {
    board = drawBoard(board.randomState, colours);
  }
  return board;
}
