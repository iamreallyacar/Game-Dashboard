import { expect, type Page } from '@playwright/test';
import { HighScoresStore } from '../../apps/server/src/database/high-scores-store.js';
import { withDatabase } from './m2-helpers.js';

export interface AudioEvent {
  readonly kind: 'tone' | 'clip';
  readonly url?: string;
}

/** Writes one finished Colour Game result through the real high score store. */
export function seedColourResult(
  playerId: string,
  score: number,
  category: 'easy' | 'normal' | 'hard',
  tilesLeft: number,
  finishedAt: string,
): void {
  withDatabase((database) => {
    new HighScoresStore(database).insertResult({
      gameId: 'colour-game',
      playerIds: [playerId],
      score,
      category,
      detailsJson: JSON.stringify({ tilesLeft }),
      detailsVersion: 1,
      finishedAt,
    });
  });
}

/** Makes one seeded Colour Game save unreadable while leaving its slot row in place. */
export function corruptColourSave(saveId: string): void {
  withDatabase((database) => {
    database
      .prepare('UPDATE save_slots SET state_json = ? WHERE save_id = ?')
      .run('{"unknownField":true}', saveId);
  });
}

/**
 * Records every started tone and every started clip with the clip's own file name. The M3
 * recorder only records the kind, which cannot tell the pop clip from the game-over clip.
 */
export async function installAudioUrlRecorder(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const events: AudioEvent[] = [];
    Object.defineProperty(window, '__audioEvents', { value: events, writable: true });

    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const response = await originalFetch(input, init);
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (!url.endsWith('.mp3')) {
        return response;
      }
      // The clip loader reads only the status, ok, and bytes, so the rest of Response is unused.
      return {
        ok: response.ok,
        status: response.status,
        arrayBuffer: async () => {
          const buffer = await response.arrayBuffer();
          Object.defineProperty(buffer, '__clipUrl', { value: url });
          return buffer;
        },
      } as Response;
    };

    class FakeGain {
      readonly gain = {
        value: 1,
        setValueAtTime: () => undefined,
        linearRampToValueAtTime: () => undefined,
        exponentialRampToValueAtTime: () => undefined,
      };

      connect(node: unknown): unknown {
        return node;
      }
    }

    class FakeOscillator {
      connect(node: unknown): unknown {
        return node;
      }

      start(): void {
        events.push({ kind: 'tone' });
      }

      stop(): void {
        // The fake envelope ends the tone.
      }
    }

    class FakeAudioContext {
      readonly state = 'running';
      readonly currentTime = 0;
      readonly destination = {};

      createGain(): FakeGain {
        return new FakeGain();
      }

      createOscillator(): FakeOscillator {
        return new FakeOscillator();
      }

      createBufferSource(): {
        buffer: { readonly __clipUrl?: string } | null;
        connect: (node: unknown) => unknown;
        start: () => void;
        stop: () => void;
        onended: (() => void) | null;
      } {
        const source = {
          buffer: null as { readonly __clipUrl?: string } | null,
          onended: null as (() => void) | null,
          connect: (node: unknown) => node,
          start: () => {
            events.push({ kind: 'clip', url: source.buffer?.__clipUrl ?? '' });
          },
          stop: () => undefined,
        };
        return source;
      }

      decodeAudioData(buffer: { readonly __clipUrl?: string }): Promise<object> {
        return Promise.resolve(buffer);
      }

      resume(): Promise<void> {
        return Promise.resolve();
      }
    }

    Object.defineProperty(window, 'AudioContext', { value: FakeAudioContext, writable: true });
    Object.defineProperty(window, 'OscillatorNode', { value: FakeOscillator, writable: true });
    Object.defineProperty(window, 'GainNode', { value: FakeGain, writable: true });
  });
}

export async function audioEvents(page: Page): Promise<readonly AudioEvent[]> {
  return page.evaluate(() => {
    const events = (window as unknown as { readonly __audioEvents?: readonly AudioEvent[] })
      .__audioEvents;
    return events ?? [];
  });
}

export async function waitForMoreAudioEvents(page: Page, previousCount: number): Promise<void> {
  await expect.poll(async () => (await audioEvents(page)).length).toBeGreaterThan(previousCount);
}
