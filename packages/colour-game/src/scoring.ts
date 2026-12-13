function isWholeNumber(value: number): boolean {
  return Number.isInteger(value);
}

export function groupPoints(tileCount: number): number {
  if (!isWholeNumber(tileCount) || tileCount < 0) {
    throw new RangeError(`A group needs a whole number of tiles, got ${String(tileCount)}`);
  }
  return tileCount < 2 ? 0 : 5 * tileCount * (tileCount - 1);
}

export function clearBonus(tilesLeft: number): number {
  if (!isWholeNumber(tilesLeft) || tilesLeft < 0 || tilesLeft > 100) {
    throw new RangeError(
      `Tiles left must be a whole number from 0 to 100, got ${String(tilesLeft)}`,
    );
  }
  return tilesLeft < 10 ? 100 * (10 - tilesLeft) : 0;
}
