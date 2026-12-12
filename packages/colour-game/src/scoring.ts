function isWholeNumber(value: number): boolean {
  return Number.isInteger(value);
}

/** Points for popping a group of the given tile count: 5 * n * (n - 1). */
export function groupPoints(tileCount: number): number {
  if (!isWholeNumber(tileCount) || tileCount < 0) {
    throw new RangeError(`A group needs a whole number of tiles, got ${String(tileCount)}`);
  }
  // A group of one or no tiles cannot be popped, so it is worth nothing.
  return tileCount < 2 ? 0 : 5 * tileCount * (tileCount - 1);
}

/** Clear bonus for a finished board: 100 * (10 - tilesLeft) under 10 tiles, otherwise 0. */
export function clearBonus(tilesLeft: number): number {
  if (!isWholeNumber(tilesLeft) || tilesLeft < 0 || tilesLeft > 100) {
    throw new RangeError(
      `Tiles left must be a whole number from 0 to 100, got ${String(tilesLeft)}`,
    );
  }
  return tilesLeft < 10 ? 100 * (10 - tilesLeft) : 0;
}
