import type { Page } from '@playwright/test';
import type { GameState as ColourGameState } from '@local/colour-game';
import { FIXED_PLAYED_AT } from '../helpers/m2.js';
import { colourGameState, insertColourSave } from '../helpers/m9.js';
import { withDatabase } from './m2-helpers.js';

export const COLOUR_SAVE_ID = '423e4567-e89b-12d3-a456-426614174000';
export const COLOUR_SEED_DEVICE = { 'x-device-id': 'seed-device-aaaa' };

export interface StartedColourSave {
  readonly saveId: string;
  readonly slotNumber: number;
  readonly playerId: string;
  readonly state: ColourGameState;
}

/** Starts a Colour Game through the real API and returns its opened save. */
export async function startColourGame(
  page: Page,
  playerId: string,
  slotNumber: number,
  difficulty: 'easy' | 'normal' | 'hard',
): Promise<StartedColourSave> {
  const response = await page.request.post(`/api/games/colour-game/slots/${String(slotNumber)}`, {
    headers: COLOUR_SEED_DEVICE,
    data: { playerId, options: { difficulty } },
  });
  if (response.status() !== 201) {
    throw new Error(`Could not start Colour Game: ${await response.text()}`);
  }
  return (await response.json()) as StartedColourSave;
}

/** Clears a Colour Game slot directly, so it works before the colour routes exist. */
export function clearColourSlot(slotNumber: number): void {
  withDatabase((database) => {
    database
      .prepare('DELETE FROM save_slots WHERE game_id = ? AND slot_number = ?')
      .run('colour-game', slotNumber);
  });
}

export function seedColourSave(
  slotNumber: number,
  playerId: string,
  options: {
    readonly score?: number;
    readonly difficulty?: 'easy' | 'normal' | 'hard';
    readonly saveId?: string;
    readonly lastPlayedAt?: string;
    readonly lockedDeviceId?: string;
    readonly state?: ColourGameState;
  } = {},
): string {
  return withDatabase((database) =>
    insertColourSave(database, {
      slotNumber,
      playerId,
      saveId: options.saveId ?? COLOUR_SAVE_ID,
      lastPlayedAt: options.lastPlayedAt ?? FIXED_PLAYED_AT,
      lockedDeviceId: options.lockedDeviceId ?? 'seed-device-aaaa',
      state:
        options.state ??
        colourGameState({
          score: options.score ?? 0,
          difficulty: options.difficulty ?? 'normal',
        }),
    }),
  );
}
