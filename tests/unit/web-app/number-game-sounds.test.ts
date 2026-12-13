import { BAD_SOUND, CHEER_SOUND } from '../../../apps/web/src/audio/clip-sounds.js';
import {
  NUMBER_GAME_PRELOADED_SOUNDS,
  NUMBER_GAME_SOUNDS,
  type NumberGameSoundName,
} from '../../../apps/web/src/games/number-game/number-game-sounds.js';
import { oneOfSound } from '../../../apps/web/src/audio/sound-player.js';
import { describe, expect, it } from 'vitest';

const SOUND_NAMES: readonly NumberGameSoundName[] = [
  'select',
  'matchShout',
  'wrongMatch',
  'addNumbers',
  'reshuffle',
  'hint',
  'stageClear',
  'gameOver',
];

describe('number-game-sounds', () => {
  it('number-game-sounds_maps_every_event_to_a_sound_and_lists_every_sound_for_preloading', () => {
    expect(Object.keys(NUMBER_GAME_SOUNDS).sort()).toEqual([...SOUND_NAMES].sort());
    for (const name of SOUND_NAMES) {
      expect(NUMBER_GAME_SOUNDS[name], name).toBeTypeOf('object');
    }
    expect(NUMBER_GAME_SOUNDS.select.kind).toBe('tones');
    expect(NUMBER_GAME_SOUNDS.matchShout).toBe(CHEER_SOUND);
    expect(NUMBER_GAME_SOUNDS.wrongMatch).toBe(BAD_SOUND);
    expect(
      BAD_SOUND.options.some(
        (option) => option.kind === 'clip' && option.url.includes('wrong-match-fanshu-cmn'),
      ),
    ).toBe(true);
    expect(
      BAD_SOUND.options.some(
        (option) => option.kind === 'clip' && option.url.includes('game-over-'),
      ),
    ).toBe(true);
    expect(
      BAD_SOUND.options.every(
        (option) =>
          option.kind === 'clip' &&
          typeof option.spokenWords === 'string' &&
          option.spokenWords.length > 0,
      ),
    ).toBe(true);
    expect(NUMBER_GAME_SOUNDS.addNumbers.kind).toBe('tones');
    expect(NUMBER_GAME_SOUNDS.hint.kind).toBe('tones');
    expect(NUMBER_GAME_SOUNDS.stageClear.kind).toBe('layered');
    expect(
      NUMBER_GAME_SOUNDS.stageClear.kind === 'layered' &&
        NUMBER_GAME_SOUNDS.stageClear.layers.includes(CHEER_SOUND),
    ).toBe(true);
    expect(NUMBER_GAME_SOUNDS.gameOver).toBe(BAD_SOUND);

    expect(NUMBER_GAME_PRELOADED_SOUNDS).toEqual(Object.values(NUMBER_GAME_SOUNDS));
    expect(oneOfSound([NUMBER_GAME_SOUNDS.select]).options).toHaveLength(1);
  });

  it('number-game-sounds_maps_every_event_including_reshuffle_to_a_sound_and_lists_every_sound_for_preloading', () => {
    expect(Object.keys(NUMBER_GAME_SOUNDS).sort()).toEqual([...SOUND_NAMES].sort());
    const sounds = new Map(Object.entries(NUMBER_GAME_SOUNDS));
    const reshuffle = sounds.get('reshuffle');
    expect(reshuffle).toBeTypeOf('object');
    expect(reshuffle?.kind).toBe('tones');
    expect(NUMBER_GAME_PRELOADED_SOUNDS).toEqual(Object.values(NUMBER_GAME_SOUNDS));
    expect(NUMBER_GAME_PRELOADED_SOUNDS).toHaveLength(SOUND_NAMES.length);
  });
});
