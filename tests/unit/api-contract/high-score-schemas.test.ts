import {
  checkContractValue,
  gameResultSchema,
  highScoresQuerySchema,
  highScoresResponseSchema,
  personalBestsParamsSchema,
  personalBestsResponseSchema,
} from '@local/game-server-api';
import { describe, expect, it } from 'vitest';

const RESULT = {
  playerId: 'Sam',
  score: 840,
  category: 'normal',
  details: { stage: 6, difficulty: 'normal' },
  finishedAt: '2026-12-03T12:00:00.000Z',
};

describe('high-score-schemas', () => {
  it('high-score-schemas_accepts_a_result_naming_one_player_and_rejects_playerIds', () => {
    expect(checkContractValue(gameResultSchema, RESULT)).toEqual({ ok: true, value: RESULT });
    expect(
      checkContractValue(gameResultSchema, {
        playerIds: ['Sam'],
        score: 840,
        category: 'normal',
        details: { stage: 6, difficulty: 'normal' },
        finishedAt: '2026-12-03T12:00:00.000Z',
      }).ok,
    ).toBe(false);
    expect(
      checkContractValue(gameResultSchema, {
        playerId: 'Sam',
        score: 840,
        category: 'normal',
        details: { stage: 6, difficulty: 'normal' },
      }).ok,
    ).toBe(false);
  });

  it('high-score-schemas_accepts_ranked_answer_lists_and_rejects_a_missing_list_field', () => {
    expect(checkContractValue(highScoresResponseSchema, { highScores: [RESULT] }).ok).toBe(true);
    expect(checkContractValue(personalBestsResponseSchema, { personalBests: [RESULT] }).ok).toBe(
      true,
    );
    expect(checkContractValue(highScoresResponseSchema, {}).ok).toBe(false);
    expect(checkContractValue(personalBestsResponseSchema, {}).ok).toBe(false);
  });

  it('high-score-schemas_checks_the_query_limits_and_personal_best_player_id', () => {
    for (const query of [{}, { category: 'hard' }, { limit: 1 }, { limit: 100 }]) {
      expect(checkContractValue(highScoresQuerySchema, query).ok, JSON.stringify(query)).toBe(true);
    }
    for (const query of [{ limit: 0 }, { limit: 101 }, { limit: 2.5 }, { limit: '5' }]) {
      expect(checkContractValue(highScoresQuerySchema, query).ok, JSON.stringify(query)).toBe(
        false,
      );
    }
    expect(
      checkContractValue(personalBestsParamsSchema, {
        gameId: 'number-game',
        playerId: 'Sam',
      }).ok,
    ).toBe(true);
    expect(
      checkContractValue(personalBestsParamsSchema, {
        gameId: 'number-game',
        playerId: ' Sam',
      }).ok,
    ).toBe(false);
  });
});
