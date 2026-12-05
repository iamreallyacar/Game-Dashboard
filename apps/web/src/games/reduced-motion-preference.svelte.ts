/** Reports whether the device asks for reduced motion (PL-20). */
export function createReducedMotionPreference(): {
  readonly reduced: boolean;
  dispose(): void;
} {
  // Environments without matchMedia, such as jsdom, have no device setting to read.
  const mediaQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  let reduced: boolean = $state(mediaQuery?.matches ?? false);
  const handleChange = (event: MediaQueryListEvent): void => {
    reduced = event.matches;
  };
  mediaQuery?.addEventListener('change', handleChange);
  return {
    get reduced() {
      return reduced;
    },
    /** Removes the device listener, so nothing changes after the screen is gone. */
    dispose() {
      mediaQuery?.removeEventListener('change', handleChange);
    },
  };
}
