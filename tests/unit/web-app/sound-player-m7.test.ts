import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clipSound,
  SoundPlayer,
  toneSound,
  type SoundPlayerEnvironment,
  type Tone,
} from '../../../apps/web/src/audio/sound-player.js';
import { MemoryStorage } from '../../../apps/web/src/test-support/memory-storage.js';

class FakeClipSource {
  buffer: AudioBuffer | null = null;
  onended: (() => void) | null = null;
  startCalls = 0;
  readonly stopTimes: (number | undefined)[] = [];
  failToStop = false;

  start(): void {
    this.startCalls += 1;
  }

  stop(when?: number): void {
    if (this.failToStop) {
      throw new Error('The source refused to stop');
    }
    this.stopTimes.push(when);
  }

  connect(node: unknown): unknown {
    return node;
  }
}

class FakeAudioContext {
  readonly state = 'running';
  readonly currentTime = 0;
  readonly destination = {};
  readonly sources: FakeClipSource[] = [];

  decodeAudioData(): Promise<AudioBuffer> {
    return Promise.resolve({ duration: 0.5 } as AudioBuffer);
  }

  createBufferSource(): FakeClipSource {
    const source = new FakeClipSource();
    this.sources.push(source);
    return source;
  }

  createGain(): { gain: { value: number }; connect: (node: unknown) => unknown } {
    return { gain: { value: 1 }, connect: (node) => node };
  }
}

const oscillators: FakeOscillatorNode[] = [];

class FakeOscillatorNode {
  startCalls = 0;
  readonly stopTimes: (number | undefined)[] = [];

  constructor(
    readonly context: unknown,
    readonly options: { readonly type: string; readonly frequency: number },
  ) {
    oscillators.push(this);
  }

  connect(node: unknown): unknown {
    return node;
  }

  start(): void {
    this.startCalls += 1;
  }

  stop(when?: number): void {
    this.stopTimes.push(when);
  }
}

class FakeGainNode {
  readonly gain = {
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  };

  constructor(
    readonly context: unknown,
    readonly options: { readonly gain: number },
  ) {}

  connect(node: unknown): unknown {
    return node;
  }
}

function setUp(): {
  readonly soundPlayer: SoundPlayer;
  readonly audioContext: FakeAudioContext;
} {
  const audioContext = new FakeAudioContext();
  const environment: SoundPlayerEnvironment = {
    storage: new MemoryStorage(),
    createAudioContext: () => audioContext as unknown as AudioContext,
    fetchClipBytes: () => Promise.resolve(new ArrayBuffer(8)),
    chooseOptionIndex: () => 0,
  };
  return { soundPlayer: new SoundPlayer(environment), audioContext };
}

async function letPromisesSettle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

const FUTURE_TONE: Tone = {
  frequencyHz: 880,
  waveform: 'sine',
  peakGain: 0.2,
  startSeconds: 5,
  fadeSeconds: 1,
};
const FUTURE_OVERTONE: Tone = {
  frequencyHz: 2428,
  waveform: 'sine',
  peakGain: 0.02,
  startSeconds: 6,
  fadeSeconds: 0.4,
};

beforeEach(() => {
  oscillators.length = 0;
  vi.stubGlobal('OscillatorNode', FakeOscillatorNode);
  vi.stubGlobal('GainNode', FakeGainNode);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('audio/sound-player M7 (SYS-23)', () => {
  it('audio_sound-player_stops_every_started_clip_and_every_scheduled_tone_when_sound_is_muted_and_plays_normally_after_unmuting', async () => {
    const { soundPlayer, audioContext } = setUp();
    soundPlayer.play(clipSound('/a.mp3'));
    soundPlayer.play(clipSound('/b.mp3'));
    soundPlayer.play(toneSound([FUTURE_TONE, FUTURE_OVERTONE]));
    await letPromisesSettle();
    expect(audioContext.sources).toHaveLength(2);
    expect(oscillators).toHaveLength(2);
    for (const oscillator of oscillators) {
      expect(oscillator.stopTimes).toHaveLength(1);
    }

    soundPlayer.setMuted(true);
    expect(audioContext.sources[0]?.stopTimes).toHaveLength(1);
    expect(audioContext.sources[1]?.stopTimes).toHaveLength(1);
    for (const oscillator of oscillators) {
      expect(oscillator.stopTimes).toHaveLength(2);
      expect(oscillator.stopTimes.at(-1)).toBe(0);
    }

    soundPlayer.setMuted(false);
    soundPlayer.play(clipSound('/c.mp3'));
    await letPromisesSettle();
    expect(audioContext.sources).toHaveLength(3);
    expect(audioContext.sources[0]?.startCalls).toBe(1);
    expect(audioContext.sources[2]?.startCalls).toBe(1);
  });

  it('audio_sound-player_logs_a_stop_failure_and_still_stops_the_rest_of_the_sounds', async () => {
    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { soundPlayer, audioContext } = setUp();
    soundPlayer.play(clipSound('/a.mp3'));
    soundPlayer.play(clipSound('/b.mp3'));
    await letPromisesSettle();
    const first = audioContext.sources[0];
    const second = audioContext.sources[1];
    if (first === undefined || second === undefined) {
      throw new Error('Both clips must have started');
    }
    first.failToStop = true;

    soundPlayer.setMuted(true);

    expect(errorLog).toHaveBeenCalled();
    expect(first.stopTimes).toHaveLength(0);
    expect(second.stopTimes).toHaveLength(1);
  });

  it('audio_sound-player_forgets_a_source_that_ends_on_its_own_so_a_later_mute_stops_only_sounds_still_playing', async () => {
    const { soundPlayer, audioContext } = setUp();
    soundPlayer.play(clipSound('/a.mp3'));
    soundPlayer.play(clipSound('/b.mp3'));
    await letPromisesSettle();
    const ended = audioContext.sources[0];
    const playing = audioContext.sources[1];
    if (ended === undefined || playing === undefined) {
      throw new Error('Both clips must have started');
    }

    ended.onended?.();
    soundPlayer.setMuted(true);

    expect(ended.stopTimes).toHaveLength(0);
    expect(playing.stopTimes).toHaveLength(1);
  });
});
