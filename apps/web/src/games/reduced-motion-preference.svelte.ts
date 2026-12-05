/**
 * Reports whether the device asks for reduced motion.
 *
 * Phase 6 stub: the real behavior is written in Phase 7. It always reports normal motion so the
 * new tests can run and fail on the missing behavior instead of failing to import the module.
 */
export function createReducedMotionPreference(): {
  readonly reduced: boolean;
  dispose(): void;
} {
  return {
    get reduced() {
      return false;
    },
    dispose() {
      // Phase 7 removes the device listener here.
    },
  };
}
