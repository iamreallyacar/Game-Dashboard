import { onDestroy } from 'svelte';
import { getSoundPlayer, type Sound, type SoundPlayer } from '../audio/sound-player.js';
import { POP_UP_LONGEST_MS } from '../components/pop-up-timing.js';
import type { BoardCurseEffect, BoardPosition } from './board-position.js';
import { createReducedMotionPreference } from './reduced-motion-preference.svelte.js';
import {
  createTimedList,
  createTimedValue,
  type TimedList,
  type TimedValue,
} from './timed-state.svelte.js';

interface Disposable {
  dispose(): void;
}

export interface PlayScreenEffects {
  readonly soundPlayer: SoundPlayer;
  readonly reducedMotion: boolean;
  readonly curseEffects: readonly BoardCurseEffect[];
  showCurse(position: BoardPosition, words: string | null): void;
  timedValue<Value>(showMs: number): TimedValue<Value>;
  timedList<Item extends { readonly id: number }>(showMs: number): TimedList<Item>;
}

export function createPlayScreenEffects(preloadedSounds: readonly Sound[]): PlayScreenEffects {
  const soundPlayer = getSoundPlayer();
  soundPlayer.preload(preloadedSounds);
  const reducedMotion = createReducedMotionPreference();
  const curseEffects = createTimedList<BoardCurseEffect>(POP_UP_LONGEST_MS);
  const disposables: Disposable[] = [reducedMotion, curseEffects];

  onDestroy(() => {
    for (const disposable of disposables) {
      disposable.dispose();
    }
  });

  return {
    soundPlayer,
    get reducedMotion() {
      return reducedMotion.reduced;
    },
    get curseEffects() {
      return curseEffects.items;
    },
    showCurse(position, words) {
      if (words === null) {
        return;
      }
      curseEffects.add((id) => ({ id, position, words }));
    },
    timedValue<Value>(showMs: number): TimedValue<Value> {
      const value = createTimedValue<Value>(showMs);
      disposables.push(value);
      return value;
    },
    timedList<Item extends { readonly id: number }>(showMs: number): TimedList<Item> {
      const list = createTimedList<Item>(showMs);
      disposables.push(list);
      return list;
    },
  };
}
