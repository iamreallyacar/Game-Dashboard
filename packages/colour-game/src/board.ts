import { drawRandomItem, type RandomState } from '@local/seeded-random';
import type { ColourId, GameState } from './types.js';

export type CellIndex = number;

export const BOARD_WIDTH = 10;

export const BOARD_CELL_COUNT = BOARD_WIDTH * BOARD_WIDTH;

export interface TileGroup {
  readonly colour: ColourId;
  readonly indexes: readonly CellIndex[];
}

export interface StartingBoard {
  readonly cells: readonly ColourId[];
  readonly randomState: RandomState;
}

export function rowOf(index: CellIndex, width: number): number {
  return Math.floor(index / width);
}

export function columnOf(index: CellIndex, width: number): number {
  return index % width;
}

function neighboursOf(index: CellIndex, cellCount: number): readonly CellIndex[] {
  const row = Math.floor(index / BOARD_WIDTH);
  const column = index % BOARD_WIDTH;
  const neighbours: CellIndex[] = [];
  if (column > 0) {
    neighbours.push(index - 1);
  }
  if (column < BOARD_WIDTH - 1) {
    neighbours.push(index + 1);
  }
  if (row > 0) {
    neighbours.push(index - BOARD_WIDTH);
  }
  if (index + BOARD_WIDTH < cellCount) {
    neighbours.push(index + BOARD_WIDTH);
  }
  return neighbours;
}

export function findTileGroup(
  cells: readonly (ColourId | null)[],
  index: CellIndex,
): TileGroup | null {
  if (!Number.isInteger(index) || index < 0 || index >= cells.length) {
    throw new RangeError(
      `Cannot find a tile group for cell ${String(index)} of ${String(cells.length)} cells`,
    );
  }
  const colour = cells[index];
  if (colour === null || colour === undefined) {
    return null;
  }

  const visited = new Set<CellIndex>([index]);
  const pending: CellIndex[] = [index];
  while (pending.length > 0) {
    const current = pending.pop();
    if (current === undefined) {
      break;
    }
    for (const neighbour of neighboursOf(current, cells.length)) {
      if (visited.has(neighbour) || cells[neighbour] !== colour) {
        continue;
      }
      visited.add(neighbour);
      pending.push(neighbour);
    }
  }

  return { colour, indexes: [...visited].sort((left, right) => left - right) };
}

export function collapseBoard(
  cells: readonly (ColourId | null)[],
  width: number,
): readonly (ColourId | null)[] {
  if (!Number.isInteger(width) || width < 1) {
    throw new RangeError(
      `The board width must be a whole number of 1 or more, got ${String(width)}`,
    );
  }
  if (cells.length % width !== 0) {
    throw new RangeError(
      `The board of ${String(cells.length)} cells is not a whole number of ${String(width)}-cell rows`,
    );
  }
  const rowCount = cells.length / width;

  const fallen: (ColourId | null)[] = Array.from({ length: cells.length }, () => null);
  const columnsWithTiles: number[] = [];
  for (let column = 0; column < width; column += 1) {
    const tiles: ColourId[] = [];
    for (let row = 0; row < rowCount; row += 1) {
      const cell = cells[row * width + column];
      if (cell !== null && cell !== undefined) {
        tiles.push(cell);
      }
    }
    if (tiles.length > 0) {
      columnsWithTiles.push(column);
    }
    const firstRow = rowCount - tiles.length;
    tiles.forEach((colour, tileIndex) => {
      fallen[(firstRow + tileIndex) * width + column] = colour;
    });
  }

  const collapsed: (ColourId | null)[] = Array.from({ length: cells.length }, () => null);
  columnsWithTiles.forEach((sourceColumn, targetColumn) => {
    for (let row = 0; row < rowCount; row += 1) {
      collapsed[row * width + targetColumn] = fallen[row * width + sourceColumn] ?? null;
    }
  });
  return collapsed;
}

export function isGameOver(state: Pick<GameState, 'cells'>): boolean {
  const { cells } = state;
  for (let index = 0; index < cells.length; index += 1) {
    const colour = cells[index];
    if (colour === null || colour === undefined) {
      continue;
    }
    const hasRightNeighbour = index % BOARD_WIDTH < BOARD_WIDTH - 1;
    const hasLowerNeighbour = index + BOARD_WIDTH < cells.length;
    if (
      (hasRightNeighbour && cells[index + 1] === colour) ||
      (hasLowerNeighbour && cells[index + BOARD_WIDTH] === colour)
    ) {
      return false;
    }
  }
  return true;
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

export function fillStartingBoard(
  colours: readonly ColourId[],
  randomState: RandomState,
): StartingBoard {
  let board = drawBoard(randomState, colours);
  while (isGameOver({ cells: board.cells })) {
    board = drawBoard(board.randomState, colours);
  }
  return board;
}
