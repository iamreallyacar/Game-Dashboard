import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SaveSlotList from '../../apps/web/src/components/SaveSlotList.svelte';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';
import {
  apiErrorResponse,
  emptyResponse,
  jsonResponse,
  stubFetch,
  type FetchStub,
} from './boundary-stubs.js';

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
    broken: true as const,
  },
};

let listSlotsHandler: () => Response;
let deleteSaveHandler: () => Response;
let fetchStub: FetchStub;

beforeEach(() => {
  listSlotsHandler = () => jsonResponse({ slots: [] });
  deleteSaveHandler = () => emptyResponse();
  fetchStub = stubFetch((request) => {
    if (request.method === 'GET' && request.pathname === '/api/games/number-game/slots') {
      return listSlotsHandler();
    }
    if (
      request.method === 'DELETE' &&
      request.pathname.startsWith('/api/games/number-game/slots/')
    ) {
      return deleteSaveHandler();
    }
    throw new Error(`Unexpected request: ${request.method} ${request.url}`);
  });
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
    listSlotsHandler = () => jsonResponse({ slots: [READABLE, { slotNumber: 2, save: null }] });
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
    expect(
      fetchStub.requests.some(
        (request) =>
          request.method === 'GET' && request.pathname === '/api/games/number-game/slots',
      ),
    ).toBe(true);
  });

  it('components_SaveSlotList_shows_a_broken_save_and_deletes_only_it', async () => {
    listSlotsHandler = () =>
      jsonResponse({ slots: [READABLE, BROKEN, { slotNumber: 3, save: null }] });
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
    await waitFor(() => {
      expect(
        fetchStub.requests.some(
          (request) =>
            request.method === 'DELETE' &&
            request.pathname === `/api/games/number-game/slots/2/saves/${BROKEN.save.saveId}`,
        ),
      ).toBe(true);
    });
  });

  it('components_SaveSlotList_shows_a_load_error_and_a_delete_error_alert', async () => {
    let loadCalls = 0;
    listSlotsHandler = () => {
      loadCalls += 1;
      if (loadCalls === 1) {
        throw new TypeError('network down');
      }
      return jsonResponse({ slots: [{ slotNumber: 1, save: null }] });
    };
    render(SaveSlotList, {
      props: { game: numberGameBrowserModule, onPickEmptySlot: vi.fn(), onPickSave: vi.fn() },
    });
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not load the save slots',
    );
    await fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Slot 1' })).toBeTruthy();
    cleanup();
    fetchStub.clear();

    listSlotsHandler = () => jsonResponse({ slots: [READABLE] });
    deleteSaveHandler = () => apiErrorResponse(410, 'save-gone', 'The save is gone');
    render(SaveSlotList, {
      props: { game: numberGameBrowserModule, onPickEmptySlot: vi.fn(), onPickSave: vi.fn() },
    });
    await fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Could not delete the save');
    await waitFor(() => {
      const slotListRequests = fetchStub.requests.filter(
        (request) =>
          request.method === 'GET' && request.pathname === '/api/games/number-game/slots',
      );
      expect(slotListRequests).toHaveLength(2);
    });
  });
});
