import {
  createRandomState,
  drawRandomFraction,
  drawRandomItem,
  drawWeightedItem,
  isRandomState,
  shuffleRandomItems,
  type RandomState,
} from '@local/seeded-random';
import { describe, expect, it } from 'vitest';

const LETTERS = ['a', 'b', 'c', 'd', 'e'] as const;

describe('seeded-random', () => {
  it('seeded-random_turns_a_safe_integer_seed_into_a_stable_32_bit_state_and_accepts_only_valid_states', () => {
    expect(createRandomState(42)).toBe(42);
    expect(createRandomState(-1)).toBe(4294967295);
    expect(createRandomState(0)).toBe(0);
    expect(createRandomState(42)).toBe(createRandomState(42));
    expect(isRandomState(0)).toBe(true);
    expect(isRandomState(4294967295)).toBe(true);
    for (const value of [-1, 1.5, 4294967296, Number.NaN, '7', null, undefined]) {
      expect(isRandomState(value), String(value)).toBe(false);
    }
    for (const seed of [1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => createRandomState(seed), String(seed)).toThrow(RangeError);
    }
  });

  it('seeded-random_draws_the_same_fraction_and_next_state_for_the_same_starting_state', () => {
    const first = drawRandomFraction(createRandomState(99));
    const second = drawRandomFraction(createRandomState(99));
    expect(second).toEqual(first);
    expect(first.value).toBeGreaterThanOrEqual(0);
    expect(first.value).toBeLessThan(1);
    expect(isRandomState(first.randomState)).toBe(true);
    expect(drawRandomFraction(7).value).not.toBe(first.value);

    let state: RandomState = createRandomState(3);
    for (let drawCount = 0; drawCount < 200; drawCount += 1) {
      const draw = drawRandomFraction(state);
      expect(isRandomState(draw.randomState)).toBe(true);
      state = draw.randomState;
    }
  });

  it('seeded-random_draws_the_same_item_and_rejects_an_empty_list', () => {
    const state = createRandomState(123);
    expect(drawRandomItem(state, LETTERS)).toEqual(drawRandomItem(state, LETTERS));
    const single = drawRandomItem(state, ['only']);
    expect(single.value).toBe('only');
    expect(isRandomState(single.randomState)).toBe(true);
    expect(() => drawRandomItem(state, [])).toThrow(RangeError);

    let currentState = createRandomState(7);
    const seen = new Set<string>();
    for (let drawCount = 0; drawCount < 500; drawCount += 1) {
      const draw = drawRandomItem(currentState, LETTERS);
      seen.add(draw.value);
      currentState = draw.randomState;
    }
    expect(seen).toEqual(new Set(LETTERS));
  });

  it('seeded-random_shuffles_items_deterministically_without_mutating_input', () => {
    const items = [...LETTERS];
    const first = shuffleRandomItems(createRandomState(123), items);
    const second = shuffleRandomItems(createRandomState(123), items);
    expect(second).toEqual(first);
    expect([...first.value].sort()).toEqual([...LETTERS].sort());
    expect(new Set(first.value).size).toBe(LETTERS.length);
    expect(items).toEqual([...LETTERS]);
    expect(isRandomState(first.randomState)).toBe(true);
    expect(shuffleRandomItems(7, [])).toEqual({ value: [], randomState: 7 });
    expect(shuffleRandomItems(7, ['only'])).toEqual({ value: ['only'], randomState: 7 });
  });

  it('seeded-random_draws_weighted_items_by_weight_and_rejects_bad_weights', () => {
    const items = [
      { name: 'common' as const, weight: 9 },
      { name: 'rare' as const, weight: 1 },
    ];
    const state = createRandomState(11);
    expect(drawWeightedItem(state, items, (item) => item.weight)).toEqual(
      drawWeightedItem(state, items, (item) => item.weight),
    );

    let currentState = state;
    let rareCount = 0;
    for (let drawCount = 0; drawCount < 5000; drawCount += 1) {
      const draw = drawWeightedItem(currentState, items, (item) => item.weight);
      if (draw.value.name === 'rare') {
        rareCount += 1;
      }
      currentState = draw.randomState;
    }
    expect(rareCount).toBeGreaterThan(400);
    expect(rareCount).toBeLessThan(600);

    for (const weight of [0, -1, 1.5, Number.NaN]) {
      expect(() => drawWeightedItem(state, items, () => weight), String(weight)).toThrow(
        RangeError,
      );
    }
    expect(() => drawWeightedItem(state, [], () => 1)).toThrow(RangeError);
  });
});
