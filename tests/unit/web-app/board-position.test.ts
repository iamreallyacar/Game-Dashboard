import { describe, expect, it } from 'vitest';
import { averagePosition } from '../../../apps/web/src/games/board-position.js';

describe('games/board-position', () => {
  it('games/board-position_returns_the_origin_for_an_empty_position_list', () => {
    expect(averagePosition([])).toEqual({ row: 0, column: 0 });
  });

  it('games/board-position_returns_the_rounded_centroid_for_occupied_positions', () => {
    expect(averagePosition([{ row: 3, column: 7 }])).toEqual({ row: 3, column: 7 });
    expect(
      averagePosition([
        { row: 1, column: 2 },
        { row: 4, column: 5 },
      ]),
    ).toEqual({ row: 3, column: 4 });
    expect(
      averagePosition([
        { row: 0, column: 0 },
        { row: 0, column: 1 },
        { row: 2, column: 8 },
      ]),
    ).toEqual({ row: 1, column: 3 });
  });
});
