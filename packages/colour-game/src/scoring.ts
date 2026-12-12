/** Points for popping a group of the given tile count: 5 * n * (n - 1). */
export function groupPoints(tileCount: number): number {
  throw new Error(`groupPoints is not implemented yet for ${String(tileCount)} tiles`);
}

/** Clear bonus for a finished board: 100 * (10 - tilesLeft) under 10 tiles, otherwise 0. */
export function clearBonus(tilesLeft: number): number {
  throw new Error(`clearBonus is not implemented yet for ${String(tilesLeft)} tiles left`);
}
