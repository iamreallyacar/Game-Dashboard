import { createRandomState, shuffleRandomItems } from '@local/seeded-random';
import { describe, expect, it } from 'vitest';

const LETTERS = ['a', 'b', 'c', 'd', 'e'] as const;

describe('seeded-random shuffle', () => {
  it('seeded-random_shuffleRandomItems_returns_every_item_once_in_a_seeded_order_without_changing_the_input', () => {
    const items = [...LETTERS];
    const first = shuffleRandomItems(createRandomState(123), items);
    const second = shuffleRandomItems(createRandomState(123), items);

    expect(second).toEqual(first);
    expect([...first.value].sort()).toEqual([...LETTERS].sort());
    expect(new Set(first.value).size).toBe(LETTERS.length);
    expect(items).toEqual([...LETTERS]);
    expect(Number.isInteger(first.randomState)).toBe(true);
    expect(first.randomState).toBeGreaterThanOrEqual(0);
    expect(first.randomState).toBeLessThanOrEqual(4294967295);
  });

  it('seeded-random_shuffleRandomItems_leaves_an_empty_list_and_a_one_item_list_in_place_with_the_same_state', () => {
    expect(shuffleRandomItems(7, [])).toEqual({ value: [], randomState: 7 });
    expect(shuffleRandomItems(7, ['only'])).toEqual({ value: ['only'], randomState: 7 });
  });
});
