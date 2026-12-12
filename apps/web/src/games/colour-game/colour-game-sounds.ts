import { bellTones } from '../../audio/bell-tones.js';
import {
  CHEER_SOUND,
  GAME_OVER_SOUND,
  WOOD_KNOCK_SOUND,
  WRONG_MATCH_SOUND,
} from '../../audio/clip-sounds.js';
import { layeredSound, toneSound, type Sound } from '../../audio/sound-player.js';

// Bell notes from the C major chord, so the game-ending clear shares its pitch with the other games.
const NOTE_C5_HZ = 523.25;
const NOTE_E5_HZ = 659.25;
const NOTE_G5_HZ = 783.99;
const NOTE_C6_HZ = 1046.5;
const BELL_RING_SECONDS = 0.9;

const CLEAR_BONUS_BELLS = toneSound([
  ...bellTones(NOTE_C5_HZ, 0, 0.22, BELL_RING_SECONDS),
  ...bellTones(NOTE_E5_HZ, 0.1, 0.22, BELL_RING_SECONDS),
  ...bellTones(NOTE_G5_HZ, 0.2, 0.22, BELL_RING_SECONDS),
  ...bellTones(NOTE_C6_HZ, 0.3, 0.25, BELL_RING_SECONDS),
]);

export type ColourGameSoundName =
  | 'select'
  | 'pop'
  | 'bigPop'
  | 'clearBonusPop'
  | 'wrongMatch'
  | 'gameOver';

/** The Colour Game sound for each event. */
export const COLOUR_GAME_SOUNDS: Readonly<Record<ColourGameSoundName, Sound>> = {
  select: toneSound([
    { frequencyHz: 440, waveform: 'sine', peakGain: 0.15, startSeconds: 0, fadeSeconds: 0.07 },
  ]),
  // A small group pops with the shared wooden knock and no cheer.
  pop: WOOD_KNOCK_SOUND,
  // A big group pops with the same knock under a Chinese cheer that names its words.
  bigPop: layeredSound([WOOD_KNOCK_SOUND, CHEER_SOUND]),
  // A game-ending clear bonus swaps the knock for a run of bells under the cheer.
  clearBonusPop: layeredSound([CLEAR_BONUS_BELLS, CHEER_SOUND]),
  wrongMatch: WRONG_MATCH_SOUND,
  gameOver: GAME_OVER_SOUND,
};

/** Every sound the Colour Game can play, for the play screen to preload. */
export const COLOUR_GAME_PRELOADED_SOUNDS: readonly Sound[] = Object.values(COLOUR_GAME_SOUNDS);
