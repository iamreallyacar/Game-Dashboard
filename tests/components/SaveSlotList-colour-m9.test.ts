// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listSlots } from '../../apps/web/src/api/game-server-api.js';
import SaveSlotList from '../../apps/web/src/components/SaveSlotList.svelte';
import { colourGameBrowserModule } from '../../apps/web/src/games/colour-game/colour-game-module.js';

vi.mock('../../apps/web/src/api/game-server-api.js', () => ({
  listSlots: vi.fn(),
  deleteSave: vi.fn(),
}));

const listSlotsMock = vi.mocked(listSlots);

beforeEach(() => {
  listSlotsMock.mockReset();
  listSlotsMock.mockResolvedValue([
    {
      slotNumber: 1,
      save: {
        saveId: '423e4567-e89b-12d3-a456-426614174000',
        playerId: 'Sam',
        lastPlayedAt: '2026-12-12T12:00:00.000Z',
        summary: { score: 1450, category: 'normal', details: { tilesLeft: 100 } },
      },
    },
    { slotNumber: 2, save: null },
  ]);
});

afterEach(cleanup);

describe('components/SaveSlotList.svelte Colour Game', () => {
  it('components_SaveSlotList_shows_a_readable_colour_slot_with_player_score_tiles_left_difficulty_and_time', async () => {
    render(SaveSlotList, {
      props: {
        game: colourGameBrowserModule,
        onPickEmptySlot: vi.fn(),
        onPickSave: vi.fn(),
      },
    });
    expect(await screen.findByRole('heading', { name: 'Slot 1' })).toBeTruthy();
    expect(screen.getByText('Sam')).toBeTruthy();
    expect(screen.getByText('1450')).toBeTruthy();
    expect(screen.getByText('Tiles left')).toBeTruthy();
    expect(screen.getByText('100')).toBeTruthy();
    expect(screen.getByText('Difficulty')).toBeTruthy();
    expect(screen.getByText('Normal')).toBeTruthy();
    expect(screen.getByText('Last played')).toBeTruthy();
    expect(screen.getByText(/12\/12\/2026/)).toBeTruthy();
    expect(listSlotsMock).toHaveBeenCalledWith('colour-game');
  });
});
