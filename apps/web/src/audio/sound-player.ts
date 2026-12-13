export interface Tone {
  readonly frequencyHz: number;
  readonly waveform: OscillatorType;
  readonly peakGain: number;
  readonly startSeconds: number;
  readonly fadeSeconds: number;
}

export interface ToneSound {
  readonly kind: 'tones';
  readonly tones: readonly Tone[];
}

export interface ClipSound {
  readonly kind: 'clip';
  readonly url: string;
  readonly gain: number;
  readonly spokenWords: string | null;
}

export interface OneOfSound {
  readonly kind: 'one-of';
  readonly options: readonly Sound[];
}

export interface LayeredSound {
  readonly kind: 'layered';
  readonly layers: readonly Sound[];
}

export type Sound = ToneSound | ClipSound | OneOfSound | LayeredSound;

export function toneSound(tones: readonly Tone[]): ToneSound {
  return { kind: 'tones', tones };
}

export function clipSound(url: string, gain = 1): ClipSound {
  return { kind: 'clip', url, gain, spokenWords: null };
}

export function spokenClipSound(url: string, spokenWords: string): ClipSound {
  return { kind: 'clip', url, gain: 1, spokenWords };
}

export function oneOfSound(options: readonly Sound[]): OneOfSound {
  if (options.length === 0) {
    throw new Error('A one-of sound needs at least one option.');
  }
  return { kind: 'one-of', options };
}

export function layeredSound(layers: readonly Sound[]): LayeredSound {
  return { kind: 'layered', layers };
}

export interface SoundPlayerEnvironment {
  readonly storage: Storage;
  readonly createAudioContext: () => AudioContext;
  readonly fetchClipBytes: (url: string) => Promise<ArrayBuffer>;
  readonly chooseOptionIndex: (optionCount: number) => number;
}

const SOUND_MUTED_STORAGE_KEY = 'game-dashboard.sound-muted';
const TONE_ATTACK_SECONDS = 0.015;
const SILENT_GAIN = 0.0001;

export class SoundPlayer {
  readonly #environment: SoundPlayerEnvironment;
  readonly #clipBytes = new Map<string, Promise<ArrayBuffer>>();
  readonly #clipBuffers = new Map<string, Promise<AudioBuffer | null>>();
  readonly #playingClips = new Set<AudioBufferSourceNode>();
  readonly #scheduledTones = new Set<OscillatorNode>();
  #audioContext: AudioContext | null = null;
  #muted: boolean;

  constructor(environment: SoundPlayerEnvironment) {
    this.#environment = environment;
    this.#muted = environment.storage.getItem(SOUND_MUTED_STORAGE_KEY) === 'true';
  }

  get muted(): boolean {
    return this.#muted;
  }

  setMuted(muted: boolean): void {
    this.#muted = muted;
    this.#environment.storage.setItem(SOUND_MUTED_STORAGE_KEY, String(muted));
    if (muted) {
      this.#stopAllSounds();
    }
  }

  preload(sounds: readonly Sound[]): void {
    for (const url of collectClipUrls(sounds)) {
      if (this.#clipBuffers.has(url)) {
        continue;
      }
      this.#fetchClipBytes(url).catch((error: unknown) => {
        console.error(`Could not preload the sound clip ${url}.`, error);
      });
    }
  }

  play(sound: Sound): string | null {
    if (this.#muted) {
      return null;
    }
    this.#audioContext ??= this.#environment.createAudioContext();
    const audioContext = this.#audioContext;
    if (audioContext.state === 'suspended') {
      audioContext.resume().catch((error: unknown) => {
        console.error('The browser refused to start sound.', error);
      });
    }
    const spokenWords = this.#playOnContext(audioContext, sound);
    return spokenWords.length > 0 ? spokenWords.join(' ') : null;
  }

  #playOnContext(audioContext: AudioContext, sound: Sound): readonly string[] {
    switch (sound.kind) {
      case 'tones': {
        const soundStartSeconds = audioContext.currentTime;
        for (const tone of sound.tones) {
          const oscillator = playTone(audioContext, tone, soundStartSeconds);
          this.#scheduledTones.add(oscillator);
          oscillator.onended = () => {
            this.#scheduledTones.delete(oscillator);
          };
        }
        return [];
      }
      case 'clip':
        this.#playClip(audioContext, sound);
        return sound.spokenWords === null ? [] : [sound.spokenWords];
      case 'one-of': {
        const optionIndex = this.#environment.chooseOptionIndex(sound.options.length);
        const option = sound.options[optionIndex];
        if (option === undefined) {
          throw new Error(`No sound option at index ${String(optionIndex)}.`);
        }
        return this.#playOnContext(audioContext, option);
      }
      case 'layered':
        return sound.layers.flatMap((layer) => this.#playOnContext(audioContext, layer));
    }
  }

  #playClip(audioContext: AudioContext, clip: ClipSound): void {
    this.#decodeClip(audioContext, clip.url)
      .then((buffer) => {
        if (buffer === null || this.#muted) {
          return;
        }
        const source = audioContext.createBufferSource();
        source.buffer = buffer;
        const volume = audioContext.createGain();
        volume.gain.value = clip.gain;
        source.connect(volume).connect(audioContext.destination);
        this.#playingClips.add(source);
        source.onended = () => {
          this.#playingClips.delete(source);
        };
        source.start();
      })
      .catch((error: unknown) => {
        console.error(`Could not play the sound clip ${clip.url}.`, error);
      });
  }

  #stopAllSounds(): void {
    for (const source of this.#playingClips) {
      try {
        source.stop();
      } catch (error) {
        console.error('Could not stop a playing sound clip.', error);
      }
    }
    this.#playingClips.clear();
    for (const oscillator of this.#scheduledTones) {
      try {
        oscillator.stop(0);
      } catch (error) {
        console.error('Could not stop a scheduled tone.', error);
      }
    }
    this.#scheduledTones.clear();
  }

  #decodeClip(audioContext: AudioContext, url: string): Promise<AudioBuffer | null> {
    let buffer = this.#clipBuffers.get(url);
    if (buffer === undefined) {
      buffer = this.#fetchClipBytes(url)
        .then((bytes) => {
          this.#clipBytes.delete(url);
          return audioContext.decodeAudioData(bytes);
        })
        .catch((error: unknown) => {
          console.error(`Could not load the sound clip ${url}.`, error);
          this.#clipBytes.delete(url);
          this.#clipBuffers.delete(url);
          return null;
        });
      this.#clipBuffers.set(url, buffer);
    }
    return buffer;
  }

  #fetchClipBytes(url: string): Promise<ArrayBuffer> {
    let bytes = this.#clipBytes.get(url);
    if (bytes === undefined) {
      bytes = this.#environment.fetchClipBytes(url).catch((error: unknown) => {
        this.#clipBytes.delete(url);
        throw error;
      });
      this.#clipBytes.set(url, bytes);
    }
    return bytes;
  }
}

function collectClipUrls(sounds: readonly Sound[]): Set<string> {
  const urls = new Set<string>();
  for (const sound of sounds) {
    switch (sound.kind) {
      case 'tones':
        break;
      case 'clip':
        urls.add(sound.url);
        break;
      case 'one-of':
        collectClipUrls(sound.options).forEach((url) => urls.add(url));
        break;
      case 'layered':
        collectClipUrls(sound.layers).forEach((url) => urls.add(url));
        break;
    }
  }
  return urls;
}

function playTone(
  audioContext: AudioContext,
  tone: Tone,
  soundStartSeconds: number,
): OscillatorNode {
  const startSeconds = soundStartSeconds + tone.startSeconds;
  const endSeconds = startSeconds + tone.fadeSeconds;
  const oscillator = new OscillatorNode(audioContext, {
    type: tone.waveform,
    frequency: tone.frequencyHz,
  });
  const envelope = new GainNode(audioContext, { gain: 0 });
  envelope.gain.setValueAtTime(0, startSeconds);
  envelope.gain.linearRampToValueAtTime(tone.peakGain, startSeconds + TONE_ATTACK_SECONDS);
  envelope.gain.exponentialRampToValueAtTime(SILENT_GAIN, endSeconds);
  oscillator.connect(envelope).connect(audioContext.destination);
  oscillator.start(startSeconds);
  oscillator.stop(endSeconds);
  return oscillator;
}

async function fetchClipBytesFromNetwork(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Fetching ${url} failed with status ${String(response.status)}.`);
  }
  return response.arrayBuffer();
}

let sharedSoundPlayer: SoundPlayer | null = null;

export function getSoundPlayer(): SoundPlayer {
  sharedSoundPlayer ??= new SoundPlayer({
    storage: window.localStorage,
    createAudioContext: () => new AudioContext(),
    fetchClipBytes: fetchClipBytesFromNetwork,
    chooseOptionIndex: (optionCount) => Math.floor(Math.random() * optionCount),
  });
  return sharedSoundPlayer;
}
