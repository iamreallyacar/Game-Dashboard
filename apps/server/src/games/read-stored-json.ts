import type { SummaryDetails } from '@local/game-server-api';
import type { StoredFormatUpgrade } from '@local/stored-values';
import { HttpError } from '../http-error.js';
import { upgradeStoredValue } from './stored-format.js';

/** Marks summary details that cannot be read, so the high score route can omit that one result. */
export class BrokenStoredValueError extends Error {
  override readonly name = 'BrokenStoredValueError';
}

/** Summary details as they are kept with a high score. */
export interface StoredSummaryDetails {
  readonly detailsJson: string;
  readonly detailsVersion: number;
}

/** Reads stored JSON, upgrades it to the newest format, and checks it, failing with a 500 error. */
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

/**
 * Reads summary details stored with a high score, upgraded and checked by the game. Broken details
 * are a non-HTTP error so the high score route can omit just that result instead of failing all.
 */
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
