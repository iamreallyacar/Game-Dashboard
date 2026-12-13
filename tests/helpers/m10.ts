import {
  COLOUR_DEFINITIONS,
  type ColourId,
  type DifficultyId,
  type GameState,
} from '@local/colour-game';

const LETTER_COLOURS: Readonly<Record<string, ColourId | null>> = {
  R: 'red',
  B: 'blue',
  G: 'green',
  Y: 'yellow',
  P: 'purple',
  '.': null,
};

const COLOUR_LETTERS: Readonly<Record<ColourId, string>> = {
  red: 'R',
  blue: 'B',
  green: 'G',
  yellow: 'Y',
  purple: 'P',
};

export function colourCellsFromRows(rows: readonly string[]): readonly (ColourId | null)[] {
  if (rows.length !== 10) {
    throw new Error(`A Colour Game board needs 10 rows, got ${String(rows.length)}`);
  }
  return rows.flatMap((row, rowIndex) => {
    if (row.length !== 10) {
      throw new Error(`Row ${String(rowIndex + 1)} needs 10 cells, got ${String(row.length)}`);
    }
    return Array.from(row, (letter, columnIndex) => {
      const colour = LETTER_COLOURS[letter];
      if (colour === undefined) {
        throw new Error(
          `Unknown board letter '${letter}' at row ${String(rowIndex + 1)} column ${String(columnIndex + 1)}`,
        );
      }
      return colour;
    });
  });
}

export interface ColourStateFromRowsOptions {
  readonly score?: number;
  readonly difficulty?: DifficultyId;
  readonly randomState?: number;
}

export function colourStateFromRows(
  rows: readonly string[],
  options: ColourStateFromRowsOptions = {},
): GameState {
  const cells = colourCellsFromRows(rows);
  return {
    cells,
    score: options.score ?? 0,
    tilesLeft: cells.filter((cell) => cell !== null).length,
    difficulty: options.difficulty ?? 'normal',
    randomState: options.randomState ?? 12345,
  };
}

export function colourTileLabel(cells: readonly (ColourId | null)[], index: number): string {
  const row = Math.floor(index / 10) + 1;
  const column = (index % 10) + 1;
  const colour = cells[index];
  if (colour === undefined) {
    throw new Error(`Cell ${String(index)} is outside the board`);
  }
  if (colour === null) {
    return `Empty, row ${String(row)} column ${String(column)}`;
  }
  const definition = COLOUR_DEFINITIONS[colour];
  return `${definition.name} ${definition.symbolLabel}, row ${String(row)} column ${String(column)}`;
}

export function colourTileLabels(cells: readonly (ColourId | null)[]): readonly string[] {
  return cells.map((_, index) => colourTileLabel(cells, index));
}

export function colourLetter(colour: ColourId): string {
  return COLOUR_LETTERS[colour];
}
