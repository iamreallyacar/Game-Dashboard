import { describe, expect, it } from 'vitest';
import {
  CHEER_SOUND,
  GAME_OVER_SOUND,
  WOOD_KNOCK_SOUND,
  WRONG_MATCH_SOUND,
} from '../../../apps/web/src/audio/clip-sounds.js';
import type { Sound } from '../../../apps/web/src/audio/sound-player.js';
import {
  COLOUR_GAME_PRELOADED_SOUNDS,
  COLOUR_GAME_SOUNDS,
  type ColourGameSoundName,
} from '../../../apps/web/src/games/colour-game/colour-game-sounds.js';

const SOUNDS = COLOUR_GAME_SOUNDS as Readonly<Record<string, Sound>>;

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

  it('colour-game-sounds_maps_a_selection_a_small_pop_a_big_pop_a_clear_bonus_pop_a_refusal_and_game_over_to_their_sounds_and_preloads_them', () => {
    expect(Object.keys(SOUNDS).sort()).toEqual([
      'bigPop',
      'clearBonusPop',
      'gameOver',
      'pop',
      'select',
      'wrongMatch',
    ]);
    expect(SOUNDS['select']?.kind).toBe('tones');
    expect(SOUNDS['pop']).toBe(WOOD_KNOCK_SOUND);
    expect(SOUNDS['bigPop']?.kind).toBe('layered');
    expect(SOUNDS['clearBonusPop']?.kind).toBe('layered');
    expect(SOUNDS['wrongMatch']).toBe(WRONG_MATCH_SOUND);
    expect(SOUNDS['gameOver']).toBe(GAME_OVER_SOUND);
    expect(COLOUR_GAME_PRELOADED_SOUNDS).toEqual(Object.values(SOUNDS));
    expect(COLOUR_GAME_PRELOADED_SOUNDS).toContain(SOUNDS['bigPop']);
    expect(COLOUR_GAME_PRELOADED_SOUNDS).toContain(SOUNDS['clearBonusPop']);
    expect(COLOUR_GAME_PRELOADED_SOUNDS).toContain(GAME_OVER_SOUND);
  });

  it('colour-game-sounds_keeps_the_small_pop_free_of_cheer_words', () => {
    if (SOUNDS['pop']?.kind !== 'clip') {
      throw new Error('The small pop must be the wooden knock clip');
    }
    expect(SOUNDS['pop'].spokenWords).toBeNull();
  });

  it('colour-game-sounds_layers_the_pop_clip_under_the_shared_cheer_for_a_big_pop', () => {
    const bigPop = SOUNDS['bigPop'];
    if (bigPop?.kind !== 'layered') {
      throw new Error('A big pop must be a layered sound');
    }
    expect(bigPop.layers).toContain(WOOD_KNOCK_SOUND);
    expect(bigPop.layers).toContain(CHEER_SOUND);
  });

  it('colour-game-sounds_layers_bell_tones_under_the_shared_cheer_for_a_game_ending_clear_bonus', () => {
    const clearBonusPop = SOUNDS['clearBonusPop'];
    if (clearBonusPop?.kind !== 'layered') {
      throw new Error('A game-ending clear-bonus pop must be a layered sound');
    }
    expect(clearBonusPop.layers).toContain(CHEER_SOUND);
    expect(clearBonusPop.layers).not.toContain(WOOD_KNOCK_SOUND);
    expect(
      clearBonusPop.layers.some((layer) => layer.kind === 'tones' && layer.tones.length > 0),
    ).toBe(true);
  });

  it('colour-game-sounds_uses_the_shared_groan_pool_alone_for_a_game_ending_pop_without_a_clear_bonus', () => {
    expect(SOUNDS['gameOver']).toBe(GAME_OVER_SOUND);
    expect(SOUNDS['gameOver']?.kind).toBe('one-of');
  });
});
