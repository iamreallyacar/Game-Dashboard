import type { StoredFormatUpgrade } from '@local/stored-values';

export const GAME_STATE_UPGRADES: readonly StoredFormatUpgrade[] = [];

export const SUMMARY_DETAILS_UPGRADES: readonly StoredFormatUpgrade[] = [];

// Phase 6 leaves the versions unset so the stored-format test fails on missing behavior.
export const CURRENT_GAME_STATE_VERSION = 0;

export const CURRENT_SUMMARY_DETAILS_VERSION = 0;
