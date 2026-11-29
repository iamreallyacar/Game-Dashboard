import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTimedList, createTimedValue } from './timed-state.svelte.js';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('createTimedValue', () => {
  it('starts empty, shows a value, and clears it after its time', () => {
    const message = createTimedValue<string>(1000);
    expect(message.current).toBeNull();
    message.show('hello');
    expect(message.current).toBe('hello');
    vi.advanceTimersByTime(999);
    expect(message.current).toBe('hello');
    vi.advanceTimersByTime(1);
    expect(message.current).toBeNull();
  });

  it('does not let an older timer clear a newer value early', () => {
    const message = createTimedValue<string>(1000);
    message.show('first');
    vi.advanceTimersByTime(800);
    message.show('second');
    vi.advanceTimersByTime(800);
    expect(message.current).toBe('second');
    vi.advanceTimersByTime(200);
    expect(message.current).toBeNull();
  });

  it('never changes after dispose', () => {
    const message = createTimedValue<string>(1000);
    message.show('hello');
    message.dispose();
    vi.advanceTimersByTime(5000);
    expect(message.current).toBe('hello');
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('createTimedList', () => {
  interface Effect {
    readonly id: number;
    readonly label: string;
  }

  it('gives each effect its own id and removes each after its own time', () => {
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

  it('never changes after dispose', () => {
    const effects = createTimedList<Effect>(1000);
    effects.add((id) => ({ id, label: 'a' }));
    effects.dispose();
    vi.advanceTimersByTime(5000);
    expect(effects.items).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});
