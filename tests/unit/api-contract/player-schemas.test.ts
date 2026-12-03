import {
  createPlayerRequestSchema,
  createPlayerResponseSchema,
  playerIdSchema,
  playerListResponseSchema,
} from '@local/game-server-api';
import { Value } from 'typebox/value';
import { describe, expect, it } from 'vitest';

describe('player-schemas', () => {
  it('player-schemas_accepts_valid_unicode_ids_and_player_response_shapes', () => {
    for (const playerId of ['Sam', 'Élodie', 'a_b.c-1', 'a'.repeat(24), 'Sam Lee', '李 明']) {
      expect(Value.Check(playerIdSchema, playerId)).toBe(true);
    }
    expect(Value.Check(playerListResponseSchema, { playerIds: ['Ana', 'Sam'] })).toBe(true);
    expect(Value.Check(createPlayerRequestSchema, { playerId: 'Sam' })).toBe(true);
    expect(Value.Check(createPlayerResponseSchema, { playerId: 'Sam' })).toBe(true);
  });

  it('player-schemas_rejects_empty_leading_trailing_double_space_over_24_and_symbols', () => {
    for (const playerId of [
      '',
      ' Sam',
      'Sam ',
      'Sam  Lee',
      'a'.repeat(25),
      'Sam<script>',
      'Sam/Lee',
      'Sam\tLee',
    ]) {
      expect(Value.Check(playerIdSchema, playerId)).toBe(false);
    }
  });
});
