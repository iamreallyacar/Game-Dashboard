import { BOARD_WIDTH, type CellIndex } from './board.js';
import type { ColourId } from './colour-set.js';

export interface TileGroup {
  readonly colour: ColourId;
  readonly indexes: readonly CellIndex[];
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
