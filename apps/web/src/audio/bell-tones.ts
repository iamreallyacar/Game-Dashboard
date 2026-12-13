import { toneSound, type Tone, type ToneSound } from './sound-player.js';

const BELL_OVERTONE_RATIO = 2.76;
const BELL_OVERTONE_GAIN_SHARE = 0.1;
const BELL_OVERTONE_RING_SHARE = 1 / 3;

const NOTE_C5_HZ = 523.25;
const NOTE_E5_HZ = 659.25;
const NOTE_G5_HZ = 783.99;
const NOTE_C6_HZ = 1046.5;
const CELEBRATION_BELL_RING_SECONDS = 0.9;

export function bellTones(
  frequencyHz: number,
  startSeconds: number,
  peakGain: number,
  ringSeconds: number,
): Tone[] {
  return [
    { frequencyHz, waveform: 'sine', peakGain, startSeconds, fadeSeconds: ringSeconds },
    {
      frequencyHz: frequencyHz * BELL_OVERTONE_RATIO,
      waveform: 'sine',
      peakGain: peakGain * BELL_OVERTONE_GAIN_SHARE,
      startSeconds,
      fadeSeconds: ringSeconds * BELL_OVERTONE_RING_SHARE,
    },
  ];
}

export const SELECT_TONE_SOUND: ToneSound = toneSound([
  { frequencyHz: 440, waveform: 'sine', peakGain: 0.15, startSeconds: 0, fadeSeconds: 0.07 },
]);

export const CELEBRATION_BELLS_SOUND: ToneSound = toneSound([
  ...bellTones(NOTE_C5_HZ, 0, 0.22, CELEBRATION_BELL_RING_SECONDS),
  ...bellTones(NOTE_E5_HZ, 0.1, 0.22, CELEBRATION_BELL_RING_SECONDS),
  ...bellTones(NOTE_G5_HZ, 0.2, 0.22, CELEBRATION_BELL_RING_SECONDS),
  ...bellTones(NOTE_C6_HZ, 0.3, 0.25, CELEBRATION_BELL_RING_SECONDS),
]);
