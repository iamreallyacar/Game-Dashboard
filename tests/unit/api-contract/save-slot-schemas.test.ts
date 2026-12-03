import {
  checkContractValue,
  openedSaveResponseSchema,
  slotListResponseSchema,
  startGameRequestSchema,
} from '@local/game-server-api';
import { describe, expect, it } from 'vitest';

const SAVE_ID = '123e4567-e89b-12d3-a456-426614174000';
const PLAYED_AT = '2026-12-03T12:00:00.000Z';
const SUMMARY = {
  score: 840,
  category: 'normal',
  details: { stage: 6, difficulty: 'normal' },
};

describe('save-slot-schemas', () => {
  it('save-slot-schemas_accepts_empty_readable_and_broken_slots', () => {
    expect(
      checkContractValue(slotListResponseSchema, {
        slots: [
          { slotNumber: 1, save: null },
          {
            slotNumber: 2,
            save: {
              saveId: SAVE_ID,
              playerId: 'Sam',
              lastPlayedAt: PLAYED_AT,
              summary: SUMMARY,
            },
          },
          {
            slotNumber: 3,
            save: {
              saveId: '223e4567-e89b-12d3-a456-426614174000',
              playerId: 'Sam',
              lastPlayedAt: PLAYED_AT,
              broken: true,
            },
          },
        ],
      }).ok,
    ).toBe(true);
  });

  it('save-slot-schemas_accepts_a_start_request_and_an_opened_save', () => {
    expect(
      checkContractValue(startGameRequestSchema, {
        playerId: 'Sam',
        options: { difficulty: 'easy' },
      }).ok,
    ).toBe(true);
    expect(
      checkContractValue(openedSaveResponseSchema, {
        saveId: SAVE_ID,
        slotNumber: 2,
        playerId: 'Sam',
        lastPlayedAt: PLAYED_AT,
        moveCount: 0,
        state: { cells: [], score: 0 },
      }).ok,
    ).toBe(true);
  });

  it('save-slot-schemas_rejects_broken_with_summary_and_incomplete_slot_rows', () => {
    const brokenWithSummary = {
      slotNumber: 2,
      save: {
        saveId: SAVE_ID,
        playerId: 'Sam',
        lastPlayedAt: PLAYED_AT,
        broken: true,
        summary: SUMMARY,
      },
    };
    expect(checkContractValue(slotListResponseSchema, { slots: [brokenWithSummary] }).ok).toBe(
      false,
    );
    expect(
      checkContractValue(slotListResponseSchema, {
        slots: [
          { slotNumber: 1, save: { playerId: 'Sam', lastPlayedAt: PLAYED_AT, summary: SUMMARY } },
        ],
      }).ok,
    ).toBe(false);
    expect(
      checkContractValue(slotListResponseSchema, {
        slots: [{ slotNumber: 1, save: { saveId: SAVE_ID, playerId: 'Sam', summary: SUMMARY } }],
      }).ok,
    ).toBe(false);
    expect(checkContractValue(startGameRequestSchema, { options: {} }).ok).toBe(false);
    expect(checkContractValue(startGameRequestSchema, { playerId: 'Sam' }).ok).toBe(false);
    expect(
      checkContractValue(openedSaveResponseSchema, {
        saveId: SAVE_ID,
        slotNumber: 1,
        playerId: 'Sam',
        lastPlayedAt: PLAYED_AT,
        state: {},
      }).ok,
    ).toBe(false);
    expect(
      checkContractValue(openedSaveResponseSchema, {
        slotNumber: 1,
        playerId: 'Sam',
        lastPlayedAt: PLAYED_AT,
        moveCount: 0,
        state: {},
      }).ok,
    ).toBe(false);
  });
});
