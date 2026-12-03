import { healthResponseSchema } from '@local/game-server-api';
import { Value } from 'typebox/value';
import { describe, expect, it } from 'vitest';

describe('health-schemas', () => {
  it('health-schemas_accepts_status_ok', () => {
    expect(Value.Check(healthResponseSchema, { status: 'ok' })).toBe(true);
  });

  it('health-schemas_rejects_any_other_status_or_a_missing_field', () => {
    for (const body of [{ status: 'down' }, { status: 'OK' }, {}, null]) {
      expect(Value.Check(healthResponseSchema, body)).toBe(false);
    }
  });
});
