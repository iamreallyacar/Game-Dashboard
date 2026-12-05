// @vitest-environment jsdom
import { createReducedMotionPreference } from '../../../apps/web/src/games/reduced-motion-preference.svelte.js';
import { afterEach, describe, expect, it, vi } from 'vitest';

type ChangeListener = (event: MediaQueryListEvent) => void;

interface MatchMediaSetup {
  change(matches: boolean): void;
  readonly listeners: Set<ChangeListener>;
  readonly list: MediaQueryList;
  readonly matchMedia: ReturnType<typeof vi.fn>;
}

// jsdom may leave matchMedia undefined, so the tests replace it and restore the stored value.
// eslint-disable-next-line @typescript-eslint/unbound-method
const originalMatchMedia = window.matchMedia;

function installMatchMedia(matches: boolean): MatchMediaSetup {
  let currentMatches = matches;
  const listeners = new Set<ChangeListener>();
  const list = {
    get matches() {
      return currentMatches;
    },
    media: '(prefers-reduced-motion: reduce)',
    onchange: null,
    addEventListener: vi.fn((type: string, listener: ChangeListener) => {
      if (type === 'change') {
        listeners.add(listener);
      }
    }),
    removeEventListener: vi.fn((type: string, listener: ChangeListener) => {
      if (type === 'change') {
        listeners.delete(listener);
      }
    }),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList;
  const matchMedia = vi.fn(() => list);
  window.matchMedia = matchMedia;
  return {
    list,
    matchMedia,
    listeners,
    change(nextMatches: boolean) {
      currentMatches = nextMatches;
      for (const listener of [...listeners]) {
        listener({ matches: nextMatches } as MediaQueryListEvent);
      }
    },
  };
}

afterEach(() => {
  window.matchMedia = originalMatchMedia;
  vi.restoreAllMocks();
});

describe('reduced-motion-preference', () => {
  it('reduced-motion-preference_starts_from_the_device_preference', () => {
    const media = installMatchMedia(true);
    const matchingPreference = createReducedMotionPreference();
    expect(media.matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
    expect(matchingPreference.reduced).toBe(true);
    matchingPreference.dispose();

    installMatchMedia(false);
    const normalPreference = createReducedMotionPreference();
    expect(normalPreference.reduced).toBe(false);
    normalPreference.dispose();
  });

  it('reduced-motion-preference_follows_a_change_while_the_screen_is_open', () => {
    const media = installMatchMedia(false);
    const preference = createReducedMotionPreference();
    expect(preference.reduced).toBe(false);
    media.change(true);
    expect(preference.reduced).toBe(true);
    media.change(false);
    expect(preference.reduced).toBe(false);
    preference.dispose();
  });

  it('reduced-motion-preference_removes_its_listener_on_dispose', () => {
    const media = installMatchMedia(false);
    const preference = createReducedMotionPreference();
    expect(media.listeners.size).toBe(1);
    preference.dispose();
    expect(media.listeners.size).toBe(0);
    media.change(true);
    expect(preference.reduced).toBe(false);
  });
});
