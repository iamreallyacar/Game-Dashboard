import type { Tone } from './sound-player.js';

const BELL_OVERTONE_RATIO = 2.76;
const BELL_OVERTONE_GAIN_SHARE = 0.1;
const BELL_OVERTONE_RING_SHARE = 1 / 3;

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
