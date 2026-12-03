// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listHighScores } from '../../apps/web/src/api/game-server-api.js';
import TopResultsTable from '../../apps/web/src/components/TopResultsTable.svelte';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';

vi.mock('../../apps/web/src/api/game-server-api.js', () => ({
  listHighScores: vi.fn(),
}));

const listHighScoresMock = vi.mocked(listHighScores);

beforeEach(() => {
  listHighScoresMock.mockReset();
});

afterEach(cleanup);

const RESULTS = [
  {
    playerId: 'Sam',
    score: 840,
    category: 'normal',
    details: { stage: 6, difficulty: 'normal' },
    finishedAt: '2026-12-03T12:00:00.000Z',
  },
  {
    playerId: 'Ana',
    score: 420,
    category: 'easy',
    details: { stage: 3, difficulty: 'easy' },
    finishedAt: '2026-12-02T12:00:00.000Z',
  },
];

describe('components/TopResultsTable.svelte', () => {
  it('components_TopResultsTable_renders_ranked_results_with_one_player_per_row', async () => {
    // The M2 boundary names one player; the current type still says playerIds.
    listHighScoresMock.mockResolvedValue(RESULTS as never);
    render(TopResultsTable, { props: { game: numberGameBrowserModule, category: null } });
    expect(await screen.findByText('Sam')).toBeTruthy();
    expect(screen.getByText('Ana')).toBeTruthy();
    expect(screen.getByText('840')).toBeTruthy();
    expect(screen.getByText(/Stage 6, Difficulty Normal/)).toBeTruthy();
    expect(screen.getByText('12/3/2026')).toBeTruthy();
    expect(screen.getByText('12/2/2026')).toBeTruthy();
    expect(screen.queryByText(/Sam, Ana/)).toBeNull();
    const bodyRows = document.querySelectorAll('tbody tr');
    expect(bodyRows[0]?.querySelector('td')?.textContent).toBe('1');
    expect(bodyRows[0]?.textContent).toContain('Sam');
    expect(bodyRows[0]?.textContent).toContain('840');
    expect(bodyRows[1]?.querySelector('td')?.textContent).toBe('2');
    expect(bodyRows[1]?.textContent).toContain('Ana');
    expect(bodyRows[1]?.textContent).toContain('420');
    expect(listHighScoresMock).toHaveBeenCalledWith('number-game', null);
  });

  it('components_TopResultsTable_shows_the_empty_message_and_an_error_alert', async () => {
    listHighScoresMock.mockResolvedValueOnce([]);
    render(TopResultsTable, { props: { game: numberGameBrowserModule, category: 'hard' } });
    expect(await screen.findByText(/No finished games yet/)).toBeTruthy();
    cleanup();

    listHighScoresMock.mockRejectedValueOnce(new Error('network down'));
    render(TopResultsTable, { props: { game: numberGameBrowserModule, category: 'hard' } });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not load the high scores');
  });
});
