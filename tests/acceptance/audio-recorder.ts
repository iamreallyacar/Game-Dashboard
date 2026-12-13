import { expect, type Page } from '@playwright/test';

export interface AudioEvent {
  readonly kind: 'tone' | 'clip';
  readonly url?: string;
}

export async function installAudioRecorder(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const events: AudioEvent[] = [];
    let stoppedClips = 0;
    Object.defineProperty(window, '__audioEvents', { value: events, writable: true });
    Object.defineProperty(window, '__stoppedClipCount', {
      get: () => stoppedClips,
      configurable: true,
    });

    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const response = await originalFetch(input, init);
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (!url.endsWith('.mp3')) {
        return response;
      }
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
        return;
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
          stop: () => {
            stoppedClips += 1;
          },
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

export async function stoppedClipCount(page: Page): Promise<number> {
  return page.evaluate(() => {
    const count = (window as unknown as { readonly __stoppedClipCount?: number })
      .__stoppedClipCount;
    return count ?? 0;
  });
}

export async function waitForMoreAudioEvents(page: Page, previousCount: number): Promise<void> {
  await expect.poll(async () => (await audioEvents(page)).length).toBeGreaterThan(previousCount);
}

export async function waitForClipEvent(page: Page, previousCount: number): Promise<void> {
  await expect
    .poll(async () =>
      (await audioEvents(page)).slice(previousCount).some((event) => event.kind === 'clip'),
    )
    .toBe(true);
}

export async function waitForClipCount(
  page: Page,
  previousCount: number,
  expectedClips: number,
): Promise<void> {
  await expect
    .poll(
      async () =>
        (await audioEvents(page)).slice(previousCount).filter((event) => event.kind === 'clip')
          .length,
    )
    .toBeGreaterThanOrEqual(expectedClips);
}

export function clipUrls(events: readonly AudioEvent[]): readonly string[] {
  return events.filter((event) => event.kind === 'clip').map((event) => event.url ?? '');
}

export function isBadClipUrl(url: string): boolean {
  return url.includes('game-over-') || url.includes('wrong-match-fanshu');
}

export function isCheerClipUrl(url: string): boolean {
  return url.length > 0 && !url.includes('wood-knock') && !isBadClipUrl(url);
}
