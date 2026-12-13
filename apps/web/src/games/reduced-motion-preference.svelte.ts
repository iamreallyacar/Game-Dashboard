export function createReducedMotionPreference(): {
  readonly reduced: boolean;
  dispose(): void;
} {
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
    dispose() {
      mediaQuery?.removeEventListener('change', handleChange);
    },
  };
}
