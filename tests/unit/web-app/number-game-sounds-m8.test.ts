import { describe, expect, it } from 'vitest';
import {
  NUMBER_GAME_PRELOADED_SOUNDS,
  NUMBER_GAME_SOUNDS,
} from '../../../apps/web/src/games/number-game/number-game-sounds.js';

const SOUND_NAMES = [
  'select',
  'matchShout',
  'wrongMatch',
  'addNumbers',
  'hint',
  'reshuffle',
  'stageClear',
  'gameOver',
] as const;

describe('number-game-sounds Reshuffle', () => {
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
