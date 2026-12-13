export interface BoardPosition {
  readonly row: number;
  readonly column: number;
}

export interface BoardCurseEffect {
  readonly id: number;
  readonly position: BoardPosition;
  readonly words: string;
}
