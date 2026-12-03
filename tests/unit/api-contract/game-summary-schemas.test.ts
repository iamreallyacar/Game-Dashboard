import { checkContractValue, gameSummarySchema } from '@local/game-server-api';
import { describe, expect, it } from 'vitest';

describe('game-summary-schemas', () => {
  it('game-summary-schemas_accepts_a_numeric_score_with_string_or_number_details', () => {
    expect(
      checkContractValue(gameSummarySchema, {
        score: 840,
        category: 'normal',
        details: { stage: 6, difficulty: 'normal' },
      }),
    ).toEqual({
      ok: true,
      value: { score: 840, category: 'normal', details: { stage: 6, difficulty: 'normal' } },
    });
    expect(
      checkContractValue(gameSummarySchema, {
        score: 420,
        category: 'standard',
        details: { linesCleared: 17, note: 'clean board' },
      }).ok,
    ).toBe(true);
  });

  it('game-summary-schemas_rejects_a_non_numeric_score_missing_category_or_bad_detail_value', () => {
    for (const value of [
      { score: '840', category: 'normal', details: { stage: 6 } },
      { score: 840, details: { stage: 6 } },
      { score: 840, category: 'normal', details: { stage: null } },
      { score: 840, category: 'normal', details: { stage: { value: 6 } } },
    ]) {
      expect(checkContractValue(gameSummarySchema, value).ok, JSON.stringify(value)).toBe(false);
    }
  });
});
