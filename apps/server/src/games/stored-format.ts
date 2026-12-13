import type { StoredFormatUpgrade } from '@local/stored-values';

export function currentFormatVersion(upgrades: readonly StoredFormatUpgrade[]): number {
  return upgrades.length + 1;
}

export function upgradeStoredValue(
  stored: unknown,
  storedVersion: number,
  upgrades: readonly StoredFormatUpgrade[],
): unknown {
  const newestVersion = currentFormatVersion(upgrades);
  if (!Number.isSafeInteger(storedVersion) || storedVersion < 1 || storedVersion > newestVersion) {
    throw new Error(
      `format version ${String(storedVersion)} is unknown. This server knows versions 1 to ` +
        String(newestVersion),
    );
  }
  return upgrades.slice(storedVersion - 1).reduce((value, upgrade) => upgrade(value), stored);
}
