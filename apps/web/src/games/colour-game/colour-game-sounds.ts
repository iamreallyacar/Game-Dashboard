import { CELEBRATION_BELLS_SOUND, SELECT_TONE_SOUND } from '../../audio/bell-tones.js';
import {
  CHEER_SOUND,
  GAME_OVER_SOUND,
  WOOD_KNOCK_SOUND,
  WRONG_MATCH_SOUND,
} from '../../audio/clip-sounds.js';
import { layeredSound, type Sound } from '../../audio/sound-player.js';

export type ColourGameSoundName =
  'select' | 'pop' | 'bigPop' | 'clearBonusPop' | 'wrongMatch' | 'gameOver';

export const COLOUR_GAME_SOUNDS: Readonly<Record<ColourGameSoundName, Sound>> = {
  select: SELECT_TONE_SOUND,
  pop: WOOD_KNOCK_SOUND,
  bigPop: layeredSound([WOOD_KNOCK_SOUND, CHEER_SOUND]),
  clearBonusPop: layeredSound([CELEBRATION_BELLS_SOUND, CHEER_SOUND]),
  wrongMatch: WRONG_MATCH_SOUND,
  gameOver: GAME_OVER_SOUND,
};

export const COLOUR_GAME_PRELOADED_SOUNDS: readonly Sound[] = Object.values(COLOUR_GAME_SOUNDS);
