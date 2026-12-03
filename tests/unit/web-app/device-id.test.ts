import { deviceIdSchema } from '@local/game-server-api';
import { Value } from 'typebox/value';
import { describe, expect, it } from 'vitest';
import { getDeviceId } from '../../../apps/web/src/api/device-id.js';
import { MemoryStorage } from '../../../apps/web/src/test-support/memory-storage.js';

describe('api/device-id', () => {
  it('api_device-id_generates_and_persists_a_valid_32_hex_id', () => {
    const storage = new MemoryStorage();
    const first = getDeviceId(storage);
    expect(first).toMatch(/^[0-9a-f]{32}$/);
    expect(Value.Check(deviceIdSchema, first)).toBe(true);
    expect(getDeviceId(storage)).toBe(first);
  });

  it('api_device-id_replaces_an_invalid_stored_id', () => {
    const storage = new MemoryStorage();
    storage.setItem('game-dashboard.device-id', 'bad id!');
    const replaced = getDeviceId(storage);
    expect(replaced).toMatch(/^[0-9a-f]{32}$/);
    expect(storage.getItem('game-dashboard.device-id')).toBe(replaced);
  });

  it('api_device-id_propagates_storage_errors', () => {
    const readFailure = {
      getItem() {
        throw new Error('storage read failed');
      },
      setItem() {
        return undefined;
      },
    } as unknown as Storage;
    expect(() => getDeviceId(readFailure)).toThrow('storage read failed');
    const writeFailure = {
      getItem() {
        return null;
      },
      setItem() {
        throw new Error('storage quota exceeded');
      },
    } as unknown as Storage;
    expect(() => getDeviceId(writeFailure)).toThrow('storage quota exceeded');
  });
});
