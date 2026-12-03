import { ConfigError, readConfig } from '../../../apps/server/src/config.js';
import { describe, expect, it } from 'vitest';

describe('config', () => {
  it('config_applies_documented_defaults_and_parses_valid_boundaries', () => {
    expect(readConfig({})).toEqual({
      host: '0.0.0.0',
      port: 3000,
      dataDir: './data',
      saveSlotsPerGame: 10,
    });
    expect(
      readConfig({
        HOST: '127.0.0.1',
        PORT: '1',
        DATA_DIR: '/srv/games',
        SAVE_SLOTS_PER_GAME: '1',
      }),
    ).toEqual({
      host: '127.0.0.1',
      port: 1,
      dataDir: '/srv/games',
      saveSlotsPerGame: 1,
    });
    expect(readConfig({ PORT: '65535', SAVE_SLOTS_PER_GAME: '100' })).toMatchObject({
      port: 65535,
      saveSlotsPerGame: 100,
    });
    expect(readConfig({ HOST: ' 127.0.0.1 ', DATA_DIR: ' ./games ' })).toMatchObject({
      host: '127.0.0.1',
      dataDir: './games',
    });
  });

  it('config_throws_config_error_naming_empty_and_out_of_range_settings', () => {
    for (const env of [
      { HOST: '' },
      { PORT: ' ' },
      { DATA_DIR: '  ' },
      { SAVE_SLOTS_PER_GAME: '' },
    ]) {
      expect(() => readConfig(env)).toThrow(ConfigError);
      const name = Object.keys(env)[0];
      expect(() => readConfig(env)).toThrow(name);
    }
    for (const env of [
      { PORT: 'abc', setting: 'PORT', range: '1 to 65535' },
      { PORT: '0', setting: 'PORT', range: '1 to 65535' },
      { PORT: '65536', setting: 'PORT', range: '1 to 65535' },
      { PORT: '3000.5', setting: 'PORT', range: '1 to 65535' },
      { SAVE_SLOTS_PER_GAME: '0', setting: 'SAVE_SLOTS_PER_GAME', range: '1 to 100' },
      { SAVE_SLOTS_PER_GAME: '101', setting: 'SAVE_SLOTS_PER_GAME', range: '1 to 100' },
      { SAVE_SLOTS_PER_GAME: '1.5', setting: 'SAVE_SLOTS_PER_GAME', range: '1 to 100' },
    ]) {
      expect(() => readConfig(env)).toThrow(ConfigError);
      expect(() => readConfig(env)).toThrow(env.setting);
      expect(() => readConfig(env)).toThrow(env.range);
    }
  });
});
