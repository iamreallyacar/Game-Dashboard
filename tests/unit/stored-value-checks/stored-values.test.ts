import { GAME_STATE_UPGRADES } from '@local/number-game';
import { findUnknownField, isWholeNumberAtLeast, readStoredFields } from '@local/stored-values';
import { describe, expect, it } from 'vitest';

describe('stored-values', () => {
  it('stored-values_reads_an_object_into_an_insertion_ordered_field_map', () => {
    const fields = readStoredFields({ stage: 6, difficulty: 'normal', constructor: 'kept' });
    expect(fields).not.toBeNull();
    expect([...(fields ?? new Map())]).toEqual([
      ['stage', 6],
      ['difficulty', 'normal'],
      ['constructor', 'kept'],
    ]);
    expect(readStoredFields({})?.has('toString')).toBe(false);
    for (const value of [[], null, undefined, 'stage', 6, () => undefined]) {
      expect(readStoredFields(value), JSON.stringify(value)).toBeNull();
    }
  });

  it('stored-values_finds_the_first_unknown_field_or_null', () => {
    expect(
      findUnknownField(
        new Map([
          ['stage', 1],
          ['extra', 2],
        ]),
        ['stage', 'difficulty'],
      ),
    ).toBe('extra');
    expect(findUnknownField(new Map([['toString', 1]]), ['stage'])).toBe('toString');
    expect(findUnknownField(new Map([['stage', 1]]), ['stage', 'difficulty'])).toBeNull();
    expect(findUnknownField(new Map(), ['stage'])).toBeNull();
  });

  it('stored-values_accepts_a_whole_number_at_or_above_the_minimum', () => {
    expect(isWholeNumberAtLeast(0, 0)).toBe(true);
    expect(isWholeNumberAtLeast(6, 1)).toBe(true);
    expect(isWholeNumberAtLeast(0, 1)).toBe(false);
    expect(isWholeNumberAtLeast(4, 5)).toBe(false);
    for (const value of [
      -1,
      1.5,
      Number.MAX_SAFE_INTEGER + 1,
      '6',
      Number.NaN,
      Infinity,
      null,
      undefined,
    ]) {
      expect(isWholeNumberAtLeast(value, 0), String(value)).toBe(false);
    }
  });

  it('stored-values_passes_the_value_through_an_upgrade_and_propagates_its_error', () => {
    const upgrade = GAME_STATE_UPGRADES[0];
    if (upgrade === undefined) {
      throw new Error('The Number Game must keep its width upgrade');
    }
    const stored = {
      width: 10,
      cells: [1, 1, null, null, null, null, null, null, null, null],
      score: 0,
      stage: 1,
      difficulty: 'normal',
      addNumbersLeft: 5,
      hintsLeft: 3,
      randomState: 12345,
    };
    expect(upgrade(stored)).not.toHaveProperty('width');
    expect(() => upgrade(null)).toThrow();
  });
});
