import { describe, expect, it } from 'vitest';
import {
  CHEER_SOUND,
  GAME_OVER_SOUND,
  WOOD_KNOCK_SOUND,
} from '../../../apps/web/src/audio/clip-sounds.js';
import {
  BLOCK_GAME_PRELOADED_SOUNDS,
  BLOCK_GAME_SOUNDS,
  lineClearSound,
  type BlockGameSoundName,
} from '../../../apps/web/src/games/block-game/block-game-sounds.js';

const SOUND_NAMES: readonly BlockGameSoundName[] = ['pickUp', 'place', 'invalidDrop', 'gameOver'];
const TONES_PER_BELL = 2;

function bellToneCount(clearedLineCount: number, streak: number): number {
  const sound = lineClearSound(clearedLineCount, streak);
  if (sound.kind !== 'layered') {
    throw new Error('The line clear sound should layer a cheer over the bells.');
  }
  const bells = sound.layers.find((layer) => layer.kind === 'tones');
  if (bells?.kind !== 'tones') {
    throw new Error('The line clear sound should include the bells.');
  }
  return bells.tones.length;
}

describe('block-game-sounds', () => {
  it('block-game-sounds_maps_each_block_game_event_to_a_sound_and_lists_every_sound_to_preload', () => {
    expect(Object.keys(BLOCK_GAME_SOUNDS).sort()).toEqual([...SOUND_NAMES].sort());
    expect(BLOCK_GAME_SOUNDS.place).toBe(WOOD_KNOCK_SOUND);
    expect(BLOCK_GAME_SOUNDS.gameOver).toBe(GAME_OVER_SOUND);
    expect(BLOCK_GAME_SOUNDS.pickUp.kind).toBe('tones');
    expect(BLOCK_GAME_SOUNDS.invalidDrop.kind).toBe('tones');
    expect(BLOCK_GAME_PRELOADED_SOUNDS).toContain(BLOCK_GAME_SOUNDS.pickUp);
    expect(BLOCK_GAME_PRELOADED_SOUNDS).toHaveLength(5);
    expect(BLOCK_GAME_PRELOADED_SOUNDS[4]).toEqual(lineClearSound(1, 1));
  });

  it('block-game-sounds_rings_more_bells_for_more_lines_or_a_streak', () => {
    expect(bellToneCount(1, 1)).toBe(1 * TONES_PER_BELL);
    expect(bellToneCount(3, 1)).toBe(3 * TONES_PER_BELL);
    expect(bellToneCount(2, 2)).toBe(3 * TONES_PER_BELL);
    expect(bellToneCount(9, 9)).toBe(5 * TONES_PER_BELL);
    const sound = lineClearSound(1, 1);
    expect(sound.kind === 'layered' && sound.layers.includes(CHEER_SOUND)).toBe(true);
  });
});
