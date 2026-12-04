// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteSave, listSlots } from '../../apps/web/src/api/game-server-api.js';
import SaveSlotList from '../../apps/web/src/components/SaveSlotList.svelte';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';

vi.mock('../../apps/web/src/api/game-server-api.js', () => ({
  listSlots: vi.fn(),
  deleteSave: vi.fn(),
}));

const listSlotsMock = vi.mocked(listSlots);
const deleteSaveMock = vi.mocked(deleteSave);

const READABLE = {
  slotNumber: 1,
  save: {
    saveId: '123e4567-e89b-12d3-a456-426614174000',
    playerId: 'Sam',
    lastPlayedAt: '2026-12-03T12:00:00.000Z',
    summary: { score: 840, category: 'normal', details: { stage: 6, difficulty: 'normal' } },
  },
};

const BROKEN = {
  slotNumber: 2,
  save: {
    saveId: '223e4567-e89b-12d3-a456-426614174000',
    playerId: 'Ana',
    lastPlayedAt: '2026-12-02T12:00:00.000Z',
    broken: true,
  },
};

beforeEach(() => {
  listSlotsMock.mockReset();
  deleteSaveMock.mockReset();
  deleteSaveMock.mockResolvedValue(undefined);
  vi.stubGlobal(
    'confirm',
    vi.fn(() => true),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('components/SaveSlotList.svelte', () => {
  it('components_SaveSlotList_lists_empty_and_readable_slots_in_order', async () => {
    listSlotsMock.mockResolvedValue([READABLE, { slotNumber: 2, save: null }] as never);
    const onPickEmptySlot = vi.fn();
    const onPickSave = vi.fn();
    render(SaveSlotList, {
      props: { game: numberGameBrowserModule, onPickEmptySlot, onPickSave },
    });
    expect(await screen.findByRole('heading', { name: 'Slot 1' })).toBeTruthy();
    expect(screen.getByText('Sam')).toBeTruthy();
    expect(screen.getByText('840')).toBeTruthy();
    expect(screen.getByText('Stage')).toBeTruthy();
    expect(screen.getByText('Normal')).toBeTruthy();
    expect(screen.getByText('Last played')).toBeTruthy();
    expect(screen.getByText(/12\/3\/2026/)).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onPickSave).toHaveBeenCalledWith(1, READABLE.save.saveId);
    await fireEvent.click(screen.getByRole('button', { name: 'New Game' }));
    expect(onPickEmptySlot).toHaveBeenCalledWith(2);
    expect(listSlotsMock).toHaveBeenCalledWith('number-game');
  });

  it('components_SaveSlotList_shows_a_broken_save_and_deletes_only_it', async () => {
    // The M2 slot list marks a broken save; the current type still requires a summary.
    listSlotsMock.mockResolvedValue([READABLE, BROKEN, { slotNumber: 3, save: null }] as never);
    render(SaveSlotList, {
      props: { game: numberGameBrowserModule, onPickEmptySlot: vi.fn(), onPickSave: vi.fn() },
    });
    expect(await screen.findByText('Ana')).toBeTruthy();
    const brokenSlot = screen.getByRole('heading', { name: 'Slot 2' }).closest('li');
    if (brokenSlot === null) {
      throw new Error('The broken save must be in a slot card');
    }
    expect(within(brokenSlot).getByText(/broken/i)).toBeTruthy();
    expect(within(brokenSlot).getByText('Last played')).toBeTruthy();
    expect(within(brokenSlot).getByText(/12\/2\/2026/)).toBeTruthy();
    expect(within(brokenSlot).queryByText('Stage')).toBeNull();
    expect(within(brokenSlot).queryByText('840')).toBeNull();
    expect(within(brokenSlot).queryByRole('button', { name: 'Continue' })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Continue' })).toHaveLength(1);
    const deleteButtons = screen.getAllByRole('button', { name: 'Delete' });
    expect(deleteButtons).toHaveLength(2);
    const brokenDeleteButton = deleteButtons[1];
    if (brokenDeleteButton === undefined) {
      throw new Error('The broken save must have a Delete control');
    }
    await fireEvent.click(brokenDeleteButton);
    expect(deleteSaveMock).toHaveBeenCalledWith({
      gameId: 'number-game',
      slotNumber: 2,
      saveId: BROKEN.save.saveId,
    });
  });

  it('components_SaveSlotList_shows_a_load_error_and_a_delete_error_alert', async () => {
    listSlotsMock.mockRejectedValueOnce(new Error('network down'));
    listSlotsMock.mockResolvedValueOnce([{ slotNumber: 1, save: null }] as never);
    render(SaveSlotList, {
      props: { game: numberGameBrowserModule, onPickEmptySlot: vi.fn(), onPickSave: vi.fn() },
    });
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not load the save slots',
    );
    await fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Slot 1' })).toBeTruthy();
    cleanup();
    listSlotsMock.mockClear();

    listSlotsMock.mockResolvedValue([READABLE] as never);
    deleteSaveMock.mockRejectedValueOnce(new Error('save-gone'));
    render(SaveSlotList, {
      props: { game: numberGameBrowserModule, onPickEmptySlot: vi.fn(), onPickSave: vi.fn() },
    });
    await fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Could not delete the save');
    await waitFor(() => {
      expect(listSlotsMock).toHaveBeenCalledTimes(2);
    });
  });
});
