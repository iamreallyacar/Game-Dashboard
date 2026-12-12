import { WOOD_KNOCK_SOUND, WRONG_MATCH_SOUND } from '../../audio/clip-sounds.js';
import { toneSound, type Sound } from '../../audio/sound-player.js';

export type ColourGameSoundName = 'select' | 'pop' | 'wrongMatch';

/** The Colour Game sound for each event. */
export const COLOUR_GAME_SOUNDS: Readonly<Record<ColourGameSoundName, Sound>> = {
  select: toneSound([
    { frequencyHz: 440, waveform: 'sine', peakGain: 0.15, startSeconds: 0, fadeSeconds: 0.07 },
  ]),
  // A small group pops with the shared wooden knock and no cheer.
  pop: WOOD_KNOCK_SOUND,
  wrongMatch: WRONG_MATCH_SOUND,
};

/** Every sound the Colour Game can play, for the play screen to preload. */
export const COLOUR_GAME_PRELOADED_SOUNDS: readonly Sound[] = Object.values(COLOUR_GAME_SOUNDS);
