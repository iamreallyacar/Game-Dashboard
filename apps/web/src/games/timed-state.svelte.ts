/** How long a message about a refused move stays on a play screen. */
export const FEEDBACK_SHOW_MS = 2500;

/** One value shown for a while: a message, or a highlight on the board. A newer value replaces the
 * older one and restarts the time, so the older timer never clears it early. */
export function createTimedValue<Value>(showMs: number): {
  readonly current: Value | null;
  show(value: Value): void;
  dispose(): void;
} {
  let current: Value | null = $state.raw(null);
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    get current() {
      return current;
    },
    show(value) {
      current = value;
      clearTimeout(timer);
      timer = setTimeout(() => {
        current = null;
      }, showMs);
    },
    /** Stops the timer, so nothing changes after the screen is gone. */
    dispose() {
      clearTimeout(timer);
    },
  };
}

/** Effects that can be on screen together, each removed after its own time. */
export function createTimedList<Item extends { readonly id: number }>(
  showMs: number,
): {
  readonly items: readonly Item[];
  add(build: (id: number) => Item): void;
  dispose(): void;
} {
  let items: readonly Item[] = $state.raw([]);
  let nextId = 0;
  let timers: readonly ReturnType<typeof setTimeout>[] = [];
  return {
    get items() {
      return items;
    },
    add(build) {
      const item = build(nextId);
      nextId += 1;
      items = [...items, item];
      const timer = setTimeout(() => {
        timers = timers.filter((pendingTimer) => pendingTimer !== timer);
        items = items.filter((shownItem) => shownItem.id !== item.id);
      }, showMs);
      timers = [...timers, timer];
    },
    /** Stops every timer, so nothing changes after the screen is gone. */
    dispose() {
      for (const timer of timers) {
        clearTimeout(timer);
      }
      timers = [];
    },
  };
}
