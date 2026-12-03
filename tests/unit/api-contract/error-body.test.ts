import { apiErrorBodySchema } from '@local/game-server-api';
import { Value } from 'typebox/value';
import { describe, expect, it } from 'vitest';

describe('error-body', () => {
  it('error-body_accepts_error_and_message_with_an_optional_reason', () => {
    expect(Value.Check(apiErrorBodySchema, { error: 'not-found', message: 'Missing' })).toBe(true);
    expect(
      Value.Check(apiErrorBodySchema, {
        error: 'move-refused',
        message: 'Refused',
        reason: 'not-a-pair',
      }),
    ).toBe(true);
  });

  it('error-body_rejects_missing_required_fields_and_wrong_types', () => {
    for (const body of [
      {},
      { error: 'not-found' },
      { message: 'Missing' },
      { error: 404, message: 'Missing' },
      { error: 'not-found', message: 'Missing', reason: 7 },
    ]) {
      expect(Value.Check(apiErrorBodySchema, body)).toBe(false);
    }
  });
});
