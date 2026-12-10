import type { ScreenPoint } from './drop-target.js';

/** How far a pointer may wobble and still count as a tap instead of a drag (SYS-20). */
export const TAP_WOBBLE_PX = 8;

/**
 * Whether a pointer has moved far enough from where its press started to count as a drag instead
 * of a tap. A move up to and including the wobble limit on both axes is still a tap.
 */
export function isPastTapWobble(pointerStart: ScreenPoint, pointer: ScreenPoint): boolean {
  return (
    Math.abs(pointer.x - pointerStart.x) > TAP_WOBBLE_PX ||
    Math.abs(pointer.y - pointerStart.y) > TAP_WOBBLE_PX
  );
}
