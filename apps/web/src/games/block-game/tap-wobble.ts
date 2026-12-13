import type { ScreenPoint } from './drop-target.js';

export const TAP_WOBBLE_PX = 8;

export function isPastTapWobble(pointerStart: ScreenPoint, pointer: ScreenPoint): boolean {
  return (
    Math.abs(pointer.x - pointerStart.x) > TAP_WOBBLE_PX ||
    Math.abs(pointer.y - pointerStart.y) > TAP_WOBBLE_PX
  );
}
