export interface BoardPosition {
  readonly row: number;
  readonly column: number;
}

export interface BoardCurseEffect {
  readonly id: number;
  readonly position: BoardPosition;
  readonly words: string;
}

export function averagePosition(positions: readonly BoardPosition[]): BoardPosition {
  if (positions.length === 0) {
    return { row: 0, column: 0 };
  }
  const rowSum = positions.reduce((sum, position) => sum + position.row, 0);
  const columnSum = positions.reduce((sum, position) => sum + position.column, 0);
  return {
    row: Math.round(rowSum / positions.length),
    column: Math.round(columnSum / positions.length),
  };
}
