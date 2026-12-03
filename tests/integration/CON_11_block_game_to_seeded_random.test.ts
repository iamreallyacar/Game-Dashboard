import { createGame } from '@local/block-game';
import { describe, expect, it } from 'vitest';

describe('CON-11 Block Game Rules to Seeded Random', () => {
  it('CON_11_block_rules_produce_the_same_hand_and_state_for_the_same_seed', () => {
    const first = createGame({ seed: 12345 });
    const second = createGame({ seed: 12345 });
    const other = createGame({ seed: 12346 });
    expect(second).toEqual(first);
    expect(other.slots).not.toEqual(first.slots);
    expect(typeof first.randomState).toBe('number');
    expect(first.randomState).toBeGreaterThanOrEqual(0);
    expect(first.randomState).toBeLessThanOrEqual(4294967295);
  });
});
