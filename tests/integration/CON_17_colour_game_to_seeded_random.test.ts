import { describe, expect, it } from 'vitest';
import { createGame, type ColourId, type DifficultyId } from '@local/colour-game';
import {
  createRandomState,
  drawRandomItem,
  isRandomState,
  type RandomState,
} from '@local/seeded-random';

const SEED = 20261212;

const PRESET_COLOURS: Readonly<Record<DifficultyId, readonly ColourId[]>> = {
  easy: ['red', 'blue', 'green'],
  normal: ['red', 'blue', 'green', 'yellow'],
  hard: ['red', 'blue', 'green', 'yellow', 'purple'],
};

function expectedFirstDraw(difficulty: DifficultyId): {
  readonly value: ColourId;
  readonly randomState: RandomState;
} {
  return drawRandomItem(createRandomState(SEED), PRESET_COLOURS[difficulty]);
}

describe('CON-17 Colour Game Rules to Seeded Random', () => {
  it('CON_17_draws_the_same_board_from_the_same_generator_state', () => {
    const firstDraw = expectedFirstDraw('normal');
    expect(isRandomState(firstDraw.randomState)).toBe(true);

    const first = createGame({ difficulty: 'normal', seed: SEED });
    const second = createGame({ difficulty: 'normal', seed: SEED });
    expect(first.cells).toEqual(second.cells);
    expect(first.randomState).toBe(second.randomState);
    expect(first.cells[0]).toBe(firstDraw.value);
    expect(new Set(first.cells).size).toBeGreaterThan(1);
  });
});
