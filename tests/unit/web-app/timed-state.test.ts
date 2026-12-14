import { createRandomState, drawRandomFraction } from '@local/seeded-random';
import {
  createTimedList,
  createTimedValue,
} from '../../../apps/web/src/games/timed-state.svelte.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

interface Effect {
  readonly id: number;
  readonly label: string;
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('games/timed-state', () => {
  it('games/timed-state_shows_a_value_for_its_time_replaces_it_with_a_newer_value_and_restarts_the_timer', () => {
    const message = createTimedValue<string>(1000);
    expect(message.current).toBeNull();
    message.show('first');
    expect(message.current).toBe('first');
    vi.advanceTimersByTime(800);
    message.show('second');
    vi.advanceTimersByTime(800);
    expect(message.current).toBe('second');
    vi.advanceTimersByTime(200);
    expect(message.current).toBeNull();
  });

  it('games/timed-state_removes_each_list_item_on_its_own_timer', () => {
    const effects = createTimedList<Effect>(1000);
    effects.add((id) => ({ id, label: 'a' }));
    vi.advanceTimersByTime(400);
    effects.add((id) => ({ id, label: 'b' }));
    expect(effects.items.map((effect) => effect.label)).toEqual(['a', 'b']);
    expect(new Set(effects.items.map((effect) => effect.id)).size).toBe(2);
    vi.advanceTimersByTime(600);
    expect(effects.items.map((effect) => effect.label)).toEqual(['b']);
    vi.advanceTimersByTime(400);
    expect(effects.items).toEqual([]);
  });

  it('games/timed-state_clears_every_timer_on_dispose', () => {
    const value = createTimedValue<string>(1000);
    const effects = createTimedList<Effect>(1000);
    value.show('hello');
    effects.add((id) => ({ id, label: 'a' }));
    value.dispose();
    effects.dispose();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(5000);
    expect(value.current).toBe('hello');
    expect(effects.items).toHaveLength(1);
  });

  it('games/timed-state_preserves_expiry_uniqueness_and_disposal_invariants_under_seeded_fuzz', () => {
    const SHOW_MS = 500;
    let rng = createRandomState(20261214);
    const drawInt = (maxExclusive: number): number => {
      const draw = drawRandomFraction(rng);
      rng = draw.randomState;
      return Math.floor(draw.value * maxExclusive);
    };

    const timedValue = createTimedValue<string>(SHOW_MS);
    const timedList = createTimedList<Effect>(SHOW_MS);
    let now = 0;
    let expectedValue: string | null = null;
    let valueExpiresAt = 0;
    let expectedItems: { readonly label: string; readonly expiresAt: number }[] = [];
    const seenIds = new Set<number>();

    for (let step = 0; step < 250; step += 1) {
      const action = drawInt(3);
      if (action === 0) {
        const label = `v-${String(step)}`;
        timedValue.show(label);
        expectedValue = label;
        valueExpiresAt = now + SHOW_MS;
      } else if (action === 1) {
        const label = `item-${String(step)}`;
        timedList.add((id) => {
          expect(seenIds.has(id)).toBe(false);
          seenIds.add(id);
          return { id, label };
        });
        expectedItems = [...expectedItems, { label, expiresAt: now + SHOW_MS }];
      } else {
        const deltaMs = 1 + drawInt(300);
        now += deltaMs;
        vi.advanceTimersByTime(deltaMs);
        if (expectedValue !== null && now >= valueExpiresAt) {
          expectedValue = null;
        }
        expectedItems = expectedItems.filter((item) => item.expiresAt > now);
      }

      expect(timedValue.current).toBe(expectedValue);
      expect(timedList.items.map((item) => item.label)).toEqual(
        expectedItems.map((item) => item.label),
      );
    }

    timedValue.show('final');
    timedList.add((id) => ({ id, label: 'final-item' }));
    const frozenValue = timedValue.current;
    const frozenLabels = timedList.items.map((item) => item.label);
    timedValue.dispose();
    timedList.dispose();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(SHOW_MS * 4);
    expect(timedValue.current).toBe(frozenValue);
    expect(timedList.items.map((item) => item.label)).toEqual(frozenLabels);
  });
});
