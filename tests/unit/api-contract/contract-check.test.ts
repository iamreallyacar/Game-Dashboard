import { checkContractValue, playerIdSchema } from '@local/game-server-api';
import { Type } from 'typebox';
import { describe, expect, it } from 'vitest';

describe('contract-check', () => {
  it('contract-check_returns_ok_with_the_typed_value_when_a_value_matches', () => {
    const schema = Type.Object({
      playerId: playerIdSchema,
      label: Type.String(),
    });
    const result = checkContractValue(schema, { playerId: 'Sam', label: 'player' });
    expect(result).toEqual({ ok: true, value: { playerId: 'Sam', label: 'player' } });
  });

  it('contract-check_returns_a_failure_naming_the_nested_json_pointer', () => {
    const schema = Type.Object({ player: Type.Object({ playerId: playerIdSchema }) });
    const result = checkContractValue(schema, { player: { playerId: '' } });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problem).toContain('/player/playerId');
    }
  });

  it('contract-check_returns_a_failure_naming_value_for_a_root_or_null_mismatch', () => {
    const schema = Type.Object({ playerId: playerIdSchema });
    for (const value of [null, undefined, 'Sam']) {
      const result = checkContractValue(schema, value);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.problem).toContain('value');
      }
    }
  });
});
