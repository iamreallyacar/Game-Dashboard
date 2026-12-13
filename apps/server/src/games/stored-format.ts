import type { SummaryDetails } from '@local/game-server-api';
import type { StoredFormatUpgrade } from '@local/stored-values';
import { HttpError } from '../http-error.js';

export class BrokenStoredValueError extends Error {
  override readonly name = 'BrokenStoredValueError';
}

export interface StoredSummaryDetails {
  readonly detailsJson: string;
  readonly detailsVersion: number;
}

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

export function readStoredJson<Parsed>(
  json: string,
  version: number,
  upgrades: readonly StoredFormatUpgrade[],
  parse: (stored: unknown) => Parsed,
  brokenError: { readonly code: string; readonly description: string },
): Parsed {
  try {
    return parse(upgradeStoredValue(JSON.parse(json), version, upgrades));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new HttpError(500, brokenError.code, `${brokenError.description}: ${reason}`);
  }
}

export const BROKEN_SAVE = {
  code: 'broken-save',
  description: 'This save is broken and cannot be used',
};

export function readStoredSummaryDetails(
  stored: StoredSummaryDetails,
  upgrades: readonly StoredFormatUpgrade[],
  parse: (stored: unknown) => SummaryDetails,
): SummaryDetails {
  try {
    return parse(
      upgradeStoredValue(JSON.parse(stored.detailsJson), stored.detailsVersion, upgrades),
    );
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new BrokenStoredValueError(
      `A stored high score is broken and cannot be shown: ${reason}`,
    );
  }
}
