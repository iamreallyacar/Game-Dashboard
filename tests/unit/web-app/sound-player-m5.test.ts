import { MemoryStorage } from '../../../apps/web/src/test-support/memory-storage.js';
import {
  SoundPlayer,
  spokenClipSound,
  toneSound,
  type SoundPlayerEnvironment,
  type Tone,
} from '../../../apps/web/src/audio/sound-player.js';
import { afterEach, describe, expect, it, vi } from 'vitest';

interface FakeSource {
  buffer: AudioBuffer | null;
  start: () => void;
  connect: (node: unknown) => unknown;
}

class FakeAudioContext {
  readonly state = 'running';
  readonly currentTime = 0;
  readonly destination = {};
  readonly startedSources: FakeSource[] = [];

  decodeAudioData(): Promise<AudioBuffer> {
    return Promise.resolve({ duration: 0.5 } as AudioBuffer);
  }

  createBufferSource(): FakeSource {
    const source: FakeSource = {
      buffer: null,
      start: () => {
        this.startedSources.push(source);
      },
      connect: (node) => node,
    };
    return source;
  }

  createGain(): { gain: { value: number }; connect: (node: unknown) => unknown } {
    return { gain: { value: 1 }, connect: (node) => node };
  }
}

const startedTones: { readonly startSeconds: number }[] = [];

class FakeOscillatorNode {
  constructor(
    readonly context: unknown,
    readonly options: { readonly type: string; readonly frequency: number },
  ) {}

  connect(node: unknown): unknown {
    return node;
  }

  start(startSeconds: number): void {
    startedTones.push({ startSeconds });
  }

  stop(): void {
    // The envelope ends the tone.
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

const TONE: Tone = {
  frequencyHz: 440,
  waveform: 'sine',
  peakGain: 0.1,
  startSeconds: 0,
  fadeSeconds: 0.1,
};

interface Setup {
  readonly soundPlayer: SoundPlayer;
  readonly audioContext: FakeAudioContext;
  readonly fetchClipBytes: ReturnType<typeof vi.fn<(url: string) => Promise<ArrayBuffer>>>;
}

function setUp(storage: MemoryStorage): Setup {
  const audioContext = new FakeAudioContext();
  const fetchClipBytes = vi.fn<(url: string) => Promise<ArrayBuffer>>(() =>
    Promise.resolve(new ArrayBuffer(8)),
  );
  const environment: SoundPlayerEnvironment = {
    storage,
    createAudioContext: () => audioContext as unknown as AudioContext,
    fetchClipBytes,
    chooseOptionIndex: () => 0,
  };
  return { soundPlayer: new SoundPlayer(environment), audioContext, fetchClipBytes };
}

async function letPromisesSettle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  startedTones.length = 0;
});

describe('sound-player per-device mute (SYS-16, SYS-23)', () => {
  it('audio/sound-player_a_player_on_separate_storage_stays_sound_on_when_another_device_is_muted', () => {
    const mutedStorage = new MemoryStorage();
    const otherDeviceStorage = new MemoryStorage();
    const mutedPlayer = setUp(mutedStorage).soundPlayer;
    const otherDevicePlayer = setUp(otherDeviceStorage).soundPlayer;

    mutedPlayer.setMuted(true);

    expect(mutedPlayer.muted).toBe(true);
    expect(otherDevicePlayer.muted).toBe(false);
    expect(setUp(mutedStorage).soundPlayer.muted).toBe(true);
    expect(setUp(otherDeviceStorage).soundPlayer.muted).toBe(false);
  });

  it('audio/sound-player_a_muted_player_starts_no_tone_or_clip_and_returns_no_words_then_plays_them_again_after_setMuted_false', async () => {
    vi.stubGlobal('OscillatorNode', FakeOscillatorNode);
    vi.stubGlobal('GainNode', FakeGainNode);
    const { soundPlayer, audioContext, fetchClipBytes } = setUp(new MemoryStorage());
    soundPlayer.setMuted(true);

    expect(soundPlayer.play(spokenClipSound('/cheer.mp3', '發'))).toBeNull();
    expect(soundPlayer.play(toneSound([TONE]))).toBeNull();
    expect(startedTones).toHaveLength(0);
    expect(fetchClipBytes).not.toHaveBeenCalled();
    await letPromisesSettle();
    expect(audioContext.startedSources).toHaveLength(0);

    soundPlayer.setMuted(false);

    expect(soundPlayer.play(spokenClipSound('/cheer.mp3', '發'))).toBe('發');
    await letPromisesSettle();
    expect(fetchClipBytes).toHaveBeenCalledTimes(1);
    expect(audioContext.startedSources).toHaveLength(1);

    soundPlayer.play(toneSound([TONE]));
    expect(startedTones).toHaveLength(1);
  });
});
