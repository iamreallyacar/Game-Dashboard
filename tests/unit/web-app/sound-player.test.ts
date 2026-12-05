import { MemoryStorage } from '../../../apps/web/src/test-support/memory-storage.js';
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
  readonly decodedBytes: ArrayBuffer[] = [];

  decodeAudioData(bytes: ArrayBuffer): Promise<AudioBuffer> {
    this.decodedBytes.push(bytes);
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

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  startedTones.length = 0;
});

describe('sound-player', () => {
  it('audio/sound-player_preloads_clips_and_plays_tones_clips_one_of_and_layered_sounds', async () => {
    vi.stubGlobal('OscillatorNode', FakeOscillatorNode);
    vi.stubGlobal('GainNode', FakeGainNode);
    const { soundPlayer, audioContext, fetchClipBytes } = setUp({ chooseOptionIndex: () => 1 });

    soundPlayer.preload([
      clipSound('/a.mp3'),
      oneOfSound([clipSound('/b.mp3'), clipSound('/c.mp3')]),
    ]);
    await letPromisesSettle();
    expect(fetchClipBytes.mock.calls.map(([url]) => url)).toEqual(['/a.mp3', '/b.mp3', '/c.mp3']);

    soundPlayer.play(toneSound([TONE, { ...TONE, startSeconds: 0.1 }]));
    expect(startedTones.map((tone) => tone.startSeconds)).toEqual([0, 0.1]);

    soundPlayer.play(clipSound('/a.mp3'));
    await letPromisesSettle();
    expect(audioContext.startedSources).toHaveLength(1);

    soundPlayer.play(oneOfSound([clipSound('/b.mp3'), clipSound('/c.mp3')]));
    await letPromisesSettle();
    expect(audioContext.startedSources).toHaveLength(2);

    soundPlayer.play(layeredSound([clipSound('/a.mp3'), clipSound('/b.mp3')]));
    await letPromisesSettle();
    expect(audioContext.startedSources).toHaveLength(4);

    expect(
      soundPlayer.play(
        layeredSound([
          clipSound('/a.mp3'),
          oneOfSound([spokenClipSound('/b.mp3', '發'), spokenClipSound('/c.mp3', '萬歲')]),
        ]),
      ),
    ).toBe('萬歲');
  });

  it('audio/sound-player_starts_no_sound_while_muted_and_returns_no_words', () => {
    const setUpResult = setUp({
      createAudioContext: () => {
        throw new Error('A muted player must not start sound.');
      },
    });
    setUpResult.soundPlayer.setMuted(true);
    expect(setUpResult.soundPlayer.play(clipSound('/a.mp3'))).toBeNull();
    expect(setUpResult.soundPlayer.play(toneSound([TONE]))).toBeNull();
    expect(setUpResult.fetchClipBytes).not.toHaveBeenCalled();
    expect(setUpResult.soundPlayer.play(spokenClipSound('/a.mp3', '發'))).toBeNull();
  });

  it('audio/sound-player_reports_a_failed_clip_load_and_a_missing_one_of_option', async () => {
    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { soundPlayer } = setUp({
      fetchClipBytes: (url) =>
        url === '/broken.mp3'
          ? Promise.reject(new Error('Not found'))
          : Promise.resolve(new ArrayBuffer(8)),
    });
    soundPlayer.play(clipSound('/broken.mp3'));
    await letPromisesSettle();
    expect(errorLog).toHaveBeenCalledWith(
      'Could not load the sound clip /broken.mp3.',
      expect.any(Error),
    );

    const noOption = setUp({ chooseOptionIndex: () => 2 });
    expect(() => noOption.soundPlayer.play(oneOfSound([clipSound('/a.mp3')]))).toThrow(
      'No sound option at index 2.',
    );
    expect(() => oneOfSound([])).toThrow('at least one option');
  });

  it('audio/sound-player_builds_tones_clips_spoken_clips_one_of_pools_and_layered_sounds', () => {
    expect(toneSound([TONE])).toEqual({ kind: 'tones', tones: [TONE] });
    expect(clipSound('/clip.mp3')).toEqual({
      kind: 'clip',
      url: '/clip.mp3',
      gain: 1,
      spokenWords: null,
    });
    expect(clipSound('/clip.mp3', 2)).toMatchObject({ gain: 2 });
    expect(spokenClipSound('/clip.mp3', '發')).toEqual({
      kind: 'clip',
      url: '/clip.mp3',
      gain: 1,
      spokenWords: '發',
    });
    expect(oneOfSound([clipSound('/a.mp3')])).toEqual({
      kind: 'one-of',
      options: [clipSound('/a.mp3')],
    });
    expect(layeredSound([clipSound('/a.mp3')])).toEqual({
      kind: 'layered',
      layers: [clipSound('/a.mp3')],
    });
  });
});
