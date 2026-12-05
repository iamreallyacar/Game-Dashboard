import { bellTones } from '../../../apps/web/src/audio/bell-tones.js';
import { describe, expect, it } from 'vitest';

describe('bell-tones', () => {
  it('audio/bell-tones_builds_a_bell_with_a_main_tone_and_a_quieter_overtone_that_fades_sooner', () => {
    const tones = bellTones(440, 0.25, 0.2, 0.9);
    expect(tones).toHaveLength(2);
    expect(tones[0]).toEqual({
      frequencyHz: 440,
      waveform: 'sine',
      peakGain: 0.2,
      startSeconds: 0.25,
      fadeSeconds: 0.9,
    });
    const overtone = tones[1];
    if (overtone === undefined) {
      throw new Error('A bell must have an overtone');
    }
    expect(overtone.frequencyHz).toBeCloseTo(440 * 2.76);
    expect(overtone.peakGain).toBeCloseTo(0.02);
    expect(overtone.startSeconds).toBe(0.25);
    expect(overtone.fadeSeconds).toBeCloseTo(0.3);
    expect(overtone.peakGain).toBeLessThan(tones[0]?.peakGain ?? 0);
    expect(overtone.fadeSeconds).toBeLessThan(tones[0]?.fadeSeconds ?? 1);
  });
});
