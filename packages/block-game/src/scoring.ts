const PLACED_CELL_POINTS = 1;
const LINE_CLEAR_POINTS = 10;

export function placementPoints(placedCellCount: number): number {
  return PLACED_CELL_POINTS * placedCellCount;
}

export function lineClearPoints(clearedLineCount: number, streak: number): number {
  return LINE_CLEAR_POINTS * clearedLineCount * clearedLineCount * streak;
}
