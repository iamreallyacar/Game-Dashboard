import { createGame } from '@local/number-game';
import { describe, expect, it } from 'vitest';

describe('CON-10 Number Game Rules to Seeded Random', () => {
  it('CON_10_number_rules_produce_the_same_board_and_state_for_the_same_seed', () => {
    const first = createGame({ difficulty: 'normal', seed: 12345 });
    const second = createGame({ difficulty: 'normal', seed: 12345 });
    const other = createGame({ difficulty: 'normal', seed: 12346 });
    expect(second).toEqual(first);
    expect(other.cells).not.toEqual(first.cells);
    expect(typeof first.randomState).toBe('number');
    expect(first.randomState).toBeGreaterThanOrEqual(0);
    expect(first.randomState).toBeLessThanOrEqual(4294967295);
  });
});
