import { toneSound, type Sound } from '../../audio/sound-player.js';

export type ColourGameSoundName = 'select' | 'pop' | 'wrongMatch';

/** The Colour Game sound for each event. Phase 7 fills in the real tones and clips. */
export const COLOUR_GAME_SOUNDS: Readonly<Record<ColourGameSoundName, Sound>> = {
  select: toneSound([]),
  pop: toneSound([]),
  wrongMatch: toneSound([]),
};

/** Every sound the Colour Game can play, for the play screen to preload. */
export const COLOUR_GAME_PRELOADED_SOUNDS: readonly Sound[] = Object.values(COLOUR_GAME_SOUNDS);
