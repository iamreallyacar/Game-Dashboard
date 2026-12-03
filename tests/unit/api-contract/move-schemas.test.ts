import { checkContractValue, moveRequestSchema, moveResponseSchema } from '@local/game-server-api';
import { describe, expect, it } from 'vitest';

const RESULT = {
  playerId: 'Sam',
  score: 840,
  category: 'normal',
  details: { stage: 6, difficulty: 'normal' },
  finishedAt: '2026-12-03T12:00:00.000Z',
};

describe('move-schemas', () => {
  it('move-schemas_accepts_applied_and_game_over_answers', () => {
    expect(checkContractValue(moveResponseSchema, { gameOver: false }).ok).toBe(true);
    expect(checkContractValue(moveResponseSchema, { gameOver: true, result: RESULT }).ok).toBe(
      true,
    );
  });

  it('move-schemas_rejects_bad_answer_variants_and_a_request_without_moveNumber', () => {
    expect(checkContractValue(moveResponseSchema, { gameOver: true }).ok).toBe(false);
    expect(checkContractValue(moveResponseSchema, { gameOver: false, result: RESULT }).ok).toBe(
      false,
    );
    expect(checkContractValue(moveRequestSchema, { move: { type: 'hint' } }).ok).toBe(false);
    expect(
      checkContractValue(moveRequestSchema, { move: { type: 'hint' }, moveNumber: 0 }).ok,
    ).toBe(true);
  });
});
