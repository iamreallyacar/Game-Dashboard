import { describe, expect, it } from 'vitest';
import {
  COLOUR_GAME_PRELOADED_SOUNDS,
  COLOUR_GAME_SOUNDS,
  type ColourGameSoundName,
} from '../../../apps/web/src/games/colour-game/colour-game-sounds.js';
import {
  CHEER_SOUND,
  WOOD_KNOCK_SOUND,
  WRONG_MATCH_SOUND,
} from '../../../apps/web/src/audio/clip-sounds.js';

const SOUND_NAMES: readonly ColourGameSoundName[] = [
  'select',
  'pop',
  'bigPop',
  'clearBonusPop',
  'wrongMatch',
  'gameOver',
];

describe('colour-game-sounds', () => {
  it('colour-game-sounds_maps_a_selection_a_pop_and_a_refusal_to_their_sounds_and_preloads_every_sound', () => {
    expect(Object.keys(COLOUR_GAME_SOUNDS).sort()).toEqual([...SOUND_NAMES].sort());
    expect(COLOUR_GAME_SOUNDS.select.kind).toBe('tones');
    expect(COLOUR_GAME_SOUNDS.pop).toBe(WOOD_KNOCK_SOUND);
    expect(COLOUR_GAME_SOUNDS.wrongMatch).toBe(WRONG_MATCH_SOUND);
    expect(COLOUR_GAME_PRELOADED_SOUNDS).toEqual(Object.values(COLOUR_GAME_SOUNDS));
  });

  it('colour-game-sounds_yields_no_cheer_words_for_a_pop_of_two_to_four_tiles', () => {
    expect(COLOUR_GAME_SOUNDS.pop).toBe(WOOD_KNOCK_SOUND);
    expect(
      COLOUR_GAME_SOUNDS.pop.kind === 'clip' ? COLOUR_GAME_SOUNDS.pop.spokenWords : 'not-a-clip',
    ).toBeNull();
    expect(COLOUR_GAME_PRELOADED_SOUNDS).not.toContain(CHEER_SOUND);
  });
});
