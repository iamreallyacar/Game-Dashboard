import { deviceHeadersSchema, saveIdSchema } from '@local/game-server-api';
import { Value } from 'typebox/value';
import { describe, expect, it } from 'vitest';

const SAVE_ID = '123e4567-e89b-12d3-a456-426614174000';

describe('request-identifiers', () => {
  it('request-identifiers_accepts_valid_8_to_64_character_device_headers', () => {
    for (const deviceId of ['12345678', 'a'.repeat(64), 'device-AAAA-1234']) {
      expect(Value.Check(deviceHeadersSchema, { 'x-device-id': deviceId })).toBe(true);
    }
  });

  it('request-identifiers_rejects_missing_out_of_range_and_invalid_character_headers', () => {
    for (const headers of [
      {},
      { 'x-device-id': '1234567' },
      { 'x-device-id': 'a'.repeat(65) },
      { 'x-device-id': 'bad id!' },
      { 'x-device-id': 'device_id' },
    ]) {
      expect(Value.Check(deviceHeadersSchema, headers)).toBe(false);
    }
  });

  it('request-identifiers_accepts_lowercase_uuid_save_ids', () => {
    expect(Value.Check(saveIdSchema, SAVE_ID)).toBe(true);
  });

  it('request-identifiers_rejects_uppercase_or_non_uuid_save_ids', () => {
    for (const saveId of [
      SAVE_ID.toUpperCase(),
      'not-a-uuid',
      '123e4567e89b12d3a456426614174000',
      '',
    ]) {
      expect(Value.Check(saveIdSchema, saveId)).toBe(false);
    }
  });
});
