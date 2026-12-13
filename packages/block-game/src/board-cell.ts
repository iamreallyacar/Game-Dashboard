const SHAPE_COLOURS = [0, 1, 2, 3, 4, 5, 6, 7] as const;
export type ShapeColour = (typeof SHAPE_COLOURS)[number];

export type BoardCell = ShapeColour | null;

export function isShapeColour(value: unknown): value is ShapeColour {
  return SHAPE_COLOURS.some((colour) => colour === value);
}
