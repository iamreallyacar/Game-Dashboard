import { expect, vi } from 'vitest';
import { getSoundPlayer, type Sound } from '../../apps/web/src/audio/sound-player.js';

export interface RecordedFetchRequest {
  readonly method: string;
  readonly url: string;
  readonly pathname: string;
  readonly searchParams: URLSearchParams;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: unknown;
}

export type FetchHandler = (request: RecordedFetchRequest) => Response | Promise<Response>;

export interface FetchStub {
  readonly requests: readonly RecordedFetchRequest[];
  clear(): void;
}

export interface RecordedTone {
  readonly frequencyHz: number;
  readonly waveform: OscillatorType;
  readonly startSeconds: number;
  readonly stopSeconds: number;
}

export interface RecordedClip {
  readonly url: string;
  readonly gain: number;
}

export interface AudioStub {
  readonly tones: readonly RecordedTone[];
  readonly clips: readonly RecordedClip[];
  clear(): void;
  reset(): void;
}

interface MutableRecordedTone {
  readonly frequencyHz: number;
  readonly waveform: OscillatorType;
  readonly startSeconds: number;
  stopSeconds: number;
}

interface FakeAudioBuffer {
  readonly clipUrl: string;
}

const SOUND_MUTED_STORAGE_KEY = 'game-dashboard.sound-muted';
const recordedTones: MutableRecordedTone[] = [];
const recordedClips: RecordedClip[] = [];
const stubbedFetchFunctions = new WeakSet<typeof fetch>();

function clipResponse(url: string): Response {
  return new Response(new TextEncoder().encode(url), {
    status: 200,
    headers: { 'content-type': 'audio/mpeg' },
  });
}

function normalizeHeaders(headersInit: HeadersInit | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (headersInit === undefined) {
    return result;
  }
  new Headers(headersInit).forEach((value, key) => {
    result[key.toLowerCase()] = value;
  });
  return result;
}

function requestUrl(input: string | URL | Request): string {
  if (typeof input === 'string') {
    return input;
  }
  if (input instanceof URL) {
    return input.toString();
  }
  return input.url;
}

function parseJsonBody(body: BodyInit | null | undefined): unknown {
  if (typeof body !== 'string') {
    return undefined;
  }
  return JSON.parse(body) as unknown;
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

export function apiErrorResponse(
  status: number,
  error: string,
  message: string,
  reason?: string,
): Response {
  return jsonResponse(
    reason === undefined ? { error, message } : { error, message, reason },
    status,
  );
}

export function emptyResponse(status = 204): Response {
  return new Response(null, { status });
}

export function stubFetch(handler: FetchHandler): FetchStub {
  const requests: RecordedFetchRequest[] = [];
  const fetchStub: typeof fetch = async (input, init) => {
    const url = requestUrl(input);
    if (!url.startsWith('/api/')) {
      return clipResponse(url);
    }
    const parsedUrl = new URL(url, 'http://localhost');
    const recorded: RecordedFetchRequest = {
      method: (init?.method ?? 'GET').toUpperCase(),
      url,
      pathname: parsedUrl.pathname,
      searchParams: parsedUrl.searchParams,
      headers: normalizeHeaders(init?.headers),
      body: parseJsonBody(init?.body),
    };
    requests.push(recorded);
    return await handler(recorded);
  };
  stubbedFetchFunctions.add(fetchStub);
  vi.stubGlobal('fetch', fetchStub);
  return {
    get requests() {
      return requests;
    },
    clear() {
      requests.length = 0;
    },
  };
}

class FakeGainNode {
  readonly gain = {
    value: 1,
    setValueAtTime: (): void => undefined,
    linearRampToValueAtTime: (): void => undefined,
    exponentialRampToValueAtTime: (): void => undefined,
  };

  constructor(_context?: unknown, options?: { readonly gain?: number }) {
    if (options?.gain !== undefined) {
      this.gain.value = options.gain;
    }
  }

  connect<Target>(destination: Target): Target {
    return destination;
  }
}

class FakeAudioBufferSourceNode {
  buffer: FakeAudioBuffer | null = null;
  onended: (() => void) | null = null;
  #gainNode: FakeGainNode | null = null;

  connect(destination: FakeGainNode): FakeGainNode {
    this.#gainNode = destination;
    return destination;
  }

  start(): void {
    if (this.buffer !== null) {
      recordedClips.push({
        url: this.buffer.clipUrl,
        gain: this.#gainNode?.gain.value ?? 1,
      });
    }
  }

  stop(): void {
    return undefined;
  }
}

class FakeOscillatorNode {
  readonly #waveform: OscillatorType;
  readonly #frequencyHz: number;
  #tone: MutableRecordedTone | null = null;
  #stopped = false;
  onended: (() => void) | null = null;

  constructor(
    _context: unknown,
    options?: { readonly type?: OscillatorType; readonly frequency?: number },
  ) {
    this.#waveform = options?.type ?? 'sine';
    this.#frequencyHz = options?.frequency ?? 440;
  }

  connect<Target>(destination: Target): Target {
    return destination;
  }

  start(when = 0): void {
    const tone: MutableRecordedTone = {
      frequencyHz: this.#frequencyHz,
      waveform: this.#waveform,
      startSeconds: when,
      stopSeconds: when,
    };
    this.#tone = tone;
    recordedTones.push(tone);
  }

  stop(when = 0): void {
    if (this.#tone !== null && !this.#stopped) {
      this.#tone.stopSeconds = when;
      this.#stopped = true;
    }
  }
}

class FakeAudioContext {
  readonly state = 'running';
  readonly currentTime = 0;
  readonly destination = {};

  resume(): Promise<void> {
    return Promise.resolve();
  }

  decodeAudioData(bytes: ArrayBuffer): Promise<FakeAudioBuffer> {
    return Promise.resolve({ clipUrl: new TextDecoder().decode(bytes) });
  }

  createBufferSource(): FakeAudioBufferSourceNode {
    return new FakeAudioBufferSourceNode();
  }

  createGain(): FakeGainNode {
    return new FakeGainNode();
  }
}

export function installAudioStub(): AudioStub {
  recordedTones.length = 0;
  recordedClips.length = 0;
  window.localStorage.removeItem(SOUND_MUTED_STORAGE_KEY);
  vi.stubGlobal('AudioContext', FakeAudioContext);
  vi.stubGlobal('OscillatorNode', FakeOscillatorNode);
  vi.stubGlobal('GainNode', FakeGainNode);
  if (!stubbedFetchFunctions.has(globalThis.fetch)) {
    const audioOnlyFetch: typeof fetch = (input) => {
      const url = requestUrl(input);
      if (!url.startsWith('/api/')) {
        return Promise.resolve(clipResponse(url));
      }
      return Promise.reject(new Error(`Unexpected API fetch in audio-only test: ${url}`));
    };
    stubbedFetchFunctions.add(audioOnlyFetch);
    vi.stubGlobal('fetch', audioOnlyFetch);
  }
  getSoundPlayer().setMuted(false);
  return {
    get tones() {
      return recordedTones;
    },
    get clips() {
      return recordedClips;
    },
    clear() {
      recordedTones.length = 0;
      recordedClips.length = 0;
    },
    reset() {
      getSoundPlayer().setMuted(true);
      recordedTones.length = 0;
      recordedClips.length = 0;
    },
  };
}

export function clipUrlsIn(sound: Sound): readonly string[] {
  switch (sound.kind) {
    case 'tones':
      return [];
    case 'clip':
      return [sound.url];
    case 'one-of':
      return sound.options.flatMap(clipUrlsIn);
    case 'layered':
      return sound.layers.flatMap(clipUrlsIn);
  }
}

export function spokenWordsIn(sound: Sound): readonly string[] {
  switch (sound.kind) {
    case 'tones':
      return [];
    case 'clip':
      return sound.spokenWords === null ? [] : [sound.spokenWords];
    case 'one-of':
      return sound.options.flatMap(spokenWordsIn);
    case 'layered':
      return sound.layers.flatMap(spokenWordsIn);
  }
}

export function tonesIn(
  sound: Sound,
): readonly { readonly frequencyHz: number; readonly waveform: OscillatorType }[] {
  switch (sound.kind) {
    case 'tones':
      return sound.tones.map((tone) => ({
        frequencyHz: tone.frequencyHz,
        waveform: tone.waveform,
      }));
    case 'clip':
      return [];
    case 'one-of':
      return sound.options.flatMap(tonesIn);
    case 'layered':
      return sound.layers.flatMap(tonesIn);
  }
}

export function hasPlayedSoundTones(audio: AudioStub, sound: Sound): boolean {
  const expected = tonesIn(sound);
  if (expected.length === 0) {
    return false;
  }
  for (let start = 0; start <= audio.tones.length - expected.length; start += 1) {
    const matches = expected.every((tone, offset) => {
      const actual = audio.tones[start + offset];
      return (
        actual !== undefined &&
        Math.abs(actual.frequencyHz - tone.frequencyHz) < 0.01 &&
        actual.waveform === tone.waveform
      );
    });
    if (matches) {
      return true;
    }
  }
  return false;
}

export function hasPlayedSoundClip(audio: AudioStub, sound: Sound): boolean {
  switch (sound.kind) {
    case 'tones':
      return false;
    case 'clip':
      return audio.clips.some((clip) => clip.url === sound.url);
    case 'one-of':
      return sound.options.some((option) => hasPlayedSoundClip(audio, option));
    case 'layered': {
      const clipLayers = sound.layers.filter((layer) => clipUrlsIn(layer).length > 0);
      return clipLayers.length > 0 && clipLayers.every((layer) => hasPlayedSoundClip(audio, layer));
    }
  }
}

export async function expectSoundPlayed(audio: AudioStub, sound: Sound): Promise<void> {
  if (tonesIn(sound).length > 0) {
    expect(hasPlayedSoundTones(audio, sound)).toBe(true);
  }
  if (clipUrlsIn(sound).length > 0) {
    await vi.waitFor(() => {
      expect(hasPlayedSoundClip(audio, sound)).toBe(true);
    });
  }
}
