import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clipSound,
  layeredSound,
  oneOfSound,
  SoundPlayer,
  spokenClipSound,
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
  readonly decodedBytes: ArrayBuffer[] = [];

  decodeAudioData(bytes: ArrayBuffer): Promise<AudioBuffer> {
    this.decodedBytes.push(bytes);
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
  readonly startTimes: number[] = [];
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

  start(startSeconds: number): void {
    this.startCalls += 1;
    this.startTimes.push(startSeconds);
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

interface Setup {
  readonly soundPlayer: SoundPlayer;
  readonly audioContext: FakeAudioContext;
  readonly storage: MemoryStorage;
  readonly fetchClipBytes: ReturnType<typeof vi.fn<(url: string) => Promise<ArrayBuffer>>>;
}

function setUp(overrides: Partial<SoundPlayerEnvironment> = {}): Setup {
  const audioContext = new FakeAudioContext();
  const storage = new MemoryStorage();
  const fetchClipBytes = vi.fn<(url: string) => Promise<ArrayBuffer>>(() =>
    Promise.resolve(new ArrayBuffer(8)),
  );
  const soundPlayer = new SoundPlayer({
    storage,
    createAudioContext: () => audioContext as unknown as AudioContext,
    fetchClipBytes,
    chooseOptionIndex: () => 0,
    ...overrides,
  });
  return { soundPlayer, audioContext, storage, fetchClipBytes };
}

async function letPromisesSettle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

const TONE: Tone = {
  frequencyHz: 440,
  waveform: 'sine',
  peakGain: 0.1,
  startSeconds: 0,
  fadeSeconds: 0.1,
};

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

describe('audio/sound-player', () => {
  it('preloads clips once without starting audio and plays tones, clips, one-of, and layered sounds', async () => {
    const preloadOnly = setUp({
      createAudioContext: () => {
        throw new Error('Preload must not create an AudioContext.');
      },
    });
    const shout = clipSound('/shout.mp3');
    preloadOnly.soundPlayer.preload([
      shout,
      oneOfSound([clipSound('/a.mp3'), shout]),
      layeredSound([shout]),
    ]);
    await letPromisesSettle();
    expect(preloadOnly.fetchClipBytes.mock.calls.map(([url]) => url)).toEqual([
      '/shout.mp3',
      '/a.mp3',
    ]);

    const { soundPlayer, audioContext, fetchClipBytes } = setUp({ chooseOptionIndex: () => 1 });
    soundPlayer.preload([
      clipSound('/a.mp3'),
      oneOfSound([clipSound('/b.mp3'), clipSound('/c.mp3')]),
    ]);
    await letPromisesSettle();
    expect(fetchClipBytes.mock.calls.map(([url]) => url)).toEqual(['/a.mp3', '/b.mp3', '/c.mp3']);

    soundPlayer.play(toneSound([TONE, { ...TONE, startSeconds: 0.1 }]));
    expect(oscillators.flatMap((osc) => osc.startTimes)).toEqual([0, 0.1]);

    soundPlayer.play(clipSound('/a.mp3'));
    soundPlayer.play(clipSound('/a.mp3'));
    await letPromisesSettle();
    soundPlayer.play(clipSound('/a.mp3'));
    await letPromisesSettle();
    expect(fetchClipBytes.mock.calls.filter(([url]) => url === '/a.mp3')).toHaveLength(1);
    expect(audioContext.decodedBytes).toHaveLength(1);
    expect(audioContext.sources).toHaveLength(3);

    soundPlayer.play(oneOfSound([clipSound('/b.mp3'), clipSound('/c.mp3')]));
    await letPromisesSettle();
    expect(audioContext.sources).toHaveLength(4);

    soundPlayer.play(layeredSound([clipSound('/a.mp3'), clipSound('/b.mp3')]));
    await letPromisesSettle();
    expect(audioContext.sources).toHaveLength(6);

    expect(
      soundPlayer.play(
        layeredSound([
          clipSound('/a.mp3'),
          oneOfSound([spokenClipSound('/b.mp3', '發'), spokenClipSound('/c.mp3', '萬歲')]),
        ]),
      ),
    ).toBe('萬歲');
  });

  it('persists per-device mute independently and silences tones, clips, and in-flight loads', async () => {
    const mutedStorage = new MemoryStorage();
    const otherDeviceStorage = new MemoryStorage();
    const {
      soundPlayer: mutedPlayer,
      audioContext,
      fetchClipBytes,
    } = setUp({
      storage: mutedStorage,
    });
    const otherDevicePlayer = setUp({ storage: otherDeviceStorage }).soundPlayer;

    expect(mutedPlayer.muted).toBe(false);
    mutedPlayer.setMuted(true);
    expect(mutedPlayer.muted).toBe(true);
    expect(otherDevicePlayer.muted).toBe(false);
    expect(setUp({ storage: mutedStorage }).soundPlayer.muted).toBe(true);
    expect(setUp({ storage: otherDeviceStorage }).soundPlayer.muted).toBe(false);

    expect(mutedPlayer.play(spokenClipSound('/cheer.mp3', '發'))).toBe('發');
    expect(
      mutedPlayer.play(
        oneOfSound([
          spokenClipSound('/curse-a.mp3', '操'),
          spokenClipSound('/curse-b.mp3', '番薯'),
        ]),
      ),
    ).toBe('操');
    expect(mutedPlayer.play(toneSound([TONE]))).toBeNull();
    expect(oscillators).toHaveLength(0);
    expect(fetchClipBytes).not.toHaveBeenCalled();
    await letPromisesSettle();
    expect(audioContext.sources).toHaveLength(0);

    mutedPlayer.setMuted(false);
    expect(setUp({ storage: mutedStorage }).soundPlayer.muted).toBe(false);
    expect(mutedPlayer.play(spokenClipSound('/cheer.mp3', '發'))).toBe('發');
    await letPromisesSettle();
    expect(fetchClipBytes).toHaveBeenCalledTimes(1);
    expect(audioContext.sources).toHaveLength(1);

    const inFlight = setUp();
    inFlight.soundPlayer.play(clipSound('/late.mp3'));
    inFlight.soundPlayer.setMuted(true);
    await letPromisesSettle();
    expect(inFlight.audioContext.sources).toHaveLength(0);
  });

  it('stops active clips and scheduled tones on mute, logs stop errors, and forgets ended sources', async () => {
    const { soundPlayer, audioContext } = setUp();
    soundPlayer.play(clipSound('/a.mp3'));
    soundPlayer.play(clipSound('/b.mp3'));
    soundPlayer.play(toneSound([FUTURE_TONE, FUTURE_OVERTONE]));
    await letPromisesSettle();
    expect(audioContext.sources).toHaveLength(2);
    expect(oscillators).toHaveLength(2);

    soundPlayer.setMuted(true);
    expect(audioContext.sources[0]?.stopTimes).toHaveLength(1);
    expect(audioContext.sources[1]?.stopTimes).toHaveLength(1);
    for (const oscillator of oscillators) {
      expect(oscillator.stopTimes.at(-1)).toBe(0);
    }

    soundPlayer.setMuted(false);
    soundPlayer.play(clipSound('/c.mp3'));
    await letPromisesSettle();
    expect(audioContext.sources).toHaveLength(3);
    expect(audioContext.sources[2]?.startCalls).toBe(1);

    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const stopFail = setUp();
    stopFail.soundPlayer.play(clipSound('/a.mp3'));
    stopFail.soundPlayer.play(clipSound('/b.mp3'));
    await letPromisesSettle();
    const [first, second] = stopFail.audioContext.sources;
    if (first === undefined || second === undefined) {
      throw new Error('Both clips must have started');
    }
    first.failToStop = true;
    stopFail.soundPlayer.setMuted(true);
    expect(errorLog).toHaveBeenCalled();
    expect(first.stopTimes).toHaveLength(0);
    expect(second.stopTimes).toHaveLength(1);

    const endedCase = setUp();
    endedCase.soundPlayer.play(clipSound('/a.mp3'));
    endedCase.soundPlayer.play(clipSound('/b.mp3'));
    await letPromisesSettle();
    const [ended, playing] = endedCase.audioContext.sources;
    if (ended === undefined || playing === undefined) {
      throw new Error('Both clips must have started');
    }
    ended.onended?.();
    endedCase.soundPlayer.setMuted(true);
    expect(ended.stopTimes).toHaveLength(0);
    expect(playing.stopTimes).toHaveLength(1);
  });

  it('recovers after failed fetch, preload, or decode and validates one-of options', async () => {
    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const fetchRetry = setUp();
    fetchRetry.fetchClipBytes.mockRejectedValueOnce(new Error('Offline'));
    fetchRetry.soundPlayer.play(clipSound('/clip.mp3'));
    await letPromisesSettle();
    expect(errorLog).toHaveBeenCalledWith(
      'Could not load the sound clip /clip.mp3.',
      expect.any(Error),
    );
    expect(fetchRetry.audioContext.sources).toHaveLength(0);
    fetchRetry.soundPlayer.play(clipSound('/clip.mp3'));
    await letPromisesSettle();
    expect(fetchRetry.fetchClipBytes).toHaveBeenCalledTimes(2);
    expect(fetchRetry.audioContext.sources).toHaveLength(1);

    const preloadRetry = setUp();
    preloadRetry.fetchClipBytes.mockRejectedValueOnce(new Error('Offline'));
    preloadRetry.soundPlayer.preload([clipSound('/clip.mp3')]);
    await letPromisesSettle();
    expect(errorLog).toHaveBeenCalledWith(
      'Could not preload the sound clip /clip.mp3.',
      expect.any(Error),
    );
    preloadRetry.soundPlayer.play(clipSound('/clip.mp3'));
    await letPromisesSettle();
    expect(preloadRetry.fetchClipBytes).toHaveBeenCalledTimes(2);
    expect(preloadRetry.audioContext.sources).toHaveLength(1);

    const decodeFail = setUp();
    decodeFail.audioContext.decodeAudioData = () => Promise.reject(new Error('Bad audio'));
    decodeFail.soundPlayer.play(clipSound('/bad.mp3'));
    await letPromisesSettle();
    expect(decodeFail.audioContext.sources).toHaveLength(0);

    const noOption = setUp({ chooseOptionIndex: () => 2 });
    expect(() => noOption.soundPlayer.play(oneOfSound([clipSound('/a.mp3')]))).toThrow(
      'No sound option at index 2.',
    );
    expect(() => oneOfSound([])).toThrow('at least one option');
  });

  it('builds sound descriptors with expected fields', () => {
    expect(toneSound([TONE])).toEqual({ kind: 'tones', tones: [TONE] });
    expect(clipSound('/clip.mp3', 2)).toEqual({
      kind: 'clip',
      url: '/clip.mp3',
      gain: 2,
      spokenWords: null,
    });
    expect(spokenClipSound('/clip.mp3', '發')).toEqual({
      kind: 'clip',
      url: '/clip.mp3',
      gain: 1,
      spokenWords: '發',
    });
  });

  it('does not re-fetch clips that have already been decoded when preload is called again', async () => {
    const { soundPlayer, fetchClipBytes } = setUp();
    const sound = clipSound('/shared-cheer.mp3');
    soundPlayer.play(sound);
    await letPromisesSettle();
    expect(fetchClipBytes).toHaveBeenCalledTimes(1);

    soundPlayer.preload([sound]);
    await letPromisesSettle();
    expect(fetchClipBytes).toHaveBeenCalledTimes(1);
  });

  it('lets rapidly triggered blessings and curses play to completion without cutting off playing clips', async () => {
    let pick = 0;
    const { soundPlayer, audioContext } = setUp({
      chooseOptionIndex: (count) => {
        const index = pick % count;
        pick += 1;
        return index;
      },
    });
    const blessings = oneOfSound([
      spokenClipSound('/cheer-1.mp3', '發'),
      spokenClipSound('/cheer-2.mp3', '旺來'),
    ]);
    const curses = oneOfSound([
      spokenClipSound('/curse-1.mp3', '操'),
      spokenClipSound('/curse-2.mp3', '番薯'),
    ]);

    expect(soundPlayer.play(blessings)).toBe('發');
    expect(soundPlayer.play(blessings)).toBe('旺來');
    expect(soundPlayer.play(curses)).toBe('操');
    expect(soundPlayer.play(curses)).toBe('番薯');
    await letPromisesSettle();

    expect(audioContext.sources).toHaveLength(4);
    for (const source of audioContext.sources) {
      expect(source.startCalls).toBe(1);
      expect(source.stopTimes).toHaveLength(0);
    }
  });

  it('does not play a pre-mute clip that finishes loading after unmuting', async () => {
    let resolveBytes: ((bytes: ArrayBuffer) => void) | undefined;
    const { soundPlayer, audioContext } = setUp({
      fetchClipBytes: () =>
        new Promise<ArrayBuffer>((resolve) => {
          resolveBytes = resolve;
        }),
    });

    soundPlayer.play(clipSound('/stale.mp3'));
    soundPlayer.setMuted(true);
    soundPlayer.setMuted(false);
    resolveBytes?.(new ArrayBuffer(8));
    await letPromisesSettle();

    expect(audioContext.sources).toHaveLength(0);
  });
});
