// The board has no layout in jsdom, so drag tests stub a square board whose cells are wide enough
// for a pointer to move beyond TAP_WOBBLE_PX and still land on the top-left cell.
const BOARD_SIZE_PX = 1000;

export function stubBlockBoardMetrics(): void {
  Object.defineProperty(HTMLElement.prototype, 'getBoundingClientRect', {
    configurable: true,
    value: () => ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: BOARD_SIZE_PX,
      bottom: BOARD_SIZE_PX,
      width: BOARD_SIZE_PX,
      height: BOARD_SIZE_PX,
      toJSON: () => ({}),
    }),
  });
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => BOARD_SIZE_PX,
  });
}
