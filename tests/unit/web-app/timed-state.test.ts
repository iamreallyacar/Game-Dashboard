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
});
