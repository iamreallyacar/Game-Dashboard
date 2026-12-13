import { CELEBRATION_BELLS_SOUND, SELECT_TONE_SOUND } from '../../audio/bell-tones.js';
import { layeredSound, toneSound, type Sound } from '../../audio/sound-player.js';
import { CHEER_SOUND, GAME_OVER_SOUND, WRONG_MATCH_SOUND } from '../../audio/clip-sounds.js';

const NOTE_C4_HZ = 261.63;
const NOTE_G4_HZ = 392.0;
const NOTE_C5_HZ = 523.25;
const NOTE_E5_HZ = 659.25;
const NOTE_G5_HZ = 783.99;

export type NumberGameSoundName =
  | 'select'
  | 'matchShout'
  | 'wrongMatch'
  | 'addNumbers'
  | 'reshuffle'
  | 'hint'
  | 'stageClear'
  | 'gameOver';

export const NUMBER_GAME_SOUNDS: Readonly<Record<NumberGameSoundName, Sound>> = {
  select: SELECT_TONE_SOUND,
  matchShout: CHEER_SOUND,
  wrongMatch: WRONG_MATCH_SOUND,
  addNumbers: toneSound([
    {
      frequencyHz: NOTE_C4_HZ,
      waveform: 'sine',
      peakGain: 0.15,
      startSeconds: 0,
      fadeSeconds: 0.15,
    },
    {
      frequencyHz: NOTE_G4_HZ,
      waveform: 'sine',
      peakGain: 0.15,
      startSeconds: 0.07,
      fadeSeconds: 0.2,
    },
  ]),
  reshuffle: toneSound([
    {
      frequencyHz: NOTE_G4_HZ,
      waveform: 'sine',
      peakGain: 0.12,
      startSeconds: 0,
      fadeSeconds: 0.12,
    },
    {
      frequencyHz: NOTE_C5_HZ,
      waveform: 'sine',
      peakGain: 0.12,
      startSeconds: 0.09,
      fadeSeconds: 0.18,
    },
  ]),
  hint: toneSound([
    { frequencyHz: NOTE_E5_HZ, waveform: 'sine', peakGain: 0.1, startSeconds: 0, fadeSeconds: 0.3 },
    {
      frequencyHz: NOTE_G5_HZ,
      waveform: 'sine',
      peakGain: 0.1,
      startSeconds: 0.1,
      fadeSeconds: 0.35,
    },
  ]),
  stageClear: layeredSound([CELEBRATION_BELLS_SOUND, CHEER_SOUND]),
  gameOver: GAME_OVER_SOUND,
};

export const NUMBER_GAME_PRELOADED_SOUNDS: readonly Sound[] = Object.values(NUMBER_GAME_SOUNDS);
