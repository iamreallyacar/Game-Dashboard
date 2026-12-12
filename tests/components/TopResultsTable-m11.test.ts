// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listHighScores } from '../../apps/web/src/api/game-server-api.js';
import TopResultsTable from '../../apps/web/src/components/TopResultsTable.svelte';
import { colourGameBrowserModule } from '../../apps/web/src/games/colour-game/colour-game-module.js';

vi.mock('../../apps/web/src/api/game-server-api.js', () => ({
  listHighScores: vi.fn(),
}));

const listHighScoresMock = vi.mocked(listHighScores);

const RESULTS = [
  {
    playerId: 'Ana',
    score: 5000,
    category: 'hard',
    details: { tilesLeft: 0 },
    finishedAt: '2026-12-05T12:00:00.000Z',
  },
  {
    playerId: 'Sam',
    score: 2860,
    category: 'normal',
    details: { tilesLeft: 4 },
    finishedAt: '2026-12-03T12:00:00.000Z',
  },
  {
    playerId: 'Lee',
    score: 1200,
    category: 'easy',
    details: { tilesLeft: 37 },
    finishedAt: '2026-12-01T12:00:00.000Z',
  },
];

beforeEach(() => {
  listHighScoresMock.mockReset();
  listHighScoresMock.mockResolvedValue(RESULTS);
});

afterEach(cleanup);

describe('components/TopResultsTable.svelte M11', () => {
  it('components_TopResultsTable_renders_colour_game_results_best_first_with_tiles_left_or_board_cleared_difficulty_and_date', async () => {
    render(TopResultsTable, { props: { game: colourGameBrowserModule, category: null } });
    expect(await screen.findByText('Ana')).toBeTruthy();
    const rows = document.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(3);
    expect(rows[0]?.textContent).toContain('Ana');
    expect(rows[0]?.textContent).toContain('5000');
    expect(rows[0]?.textContent).toContain('Tiles left board cleared');
    expect(rows[0]?.textContent).toContain('Difficulty Hard');
    expect(rows[0]?.textContent).toContain('12/5/2026');
    expect(rows[1]?.textContent).toContain('Sam');
    expect(rows[1]?.textContent).toContain('2860');
    expect(rows[1]?.textContent).toContain('Tiles left 4');
    expect(rows[1]?.textContent).toContain('Difficulty Normal');
    expect(rows[2]?.textContent).toContain('Lee');
    expect(rows[2]?.textContent).toContain('1200');
    expect(rows[2]?.textContent).toContain('Tiles left 37');
    expect(rows[2]?.textContent).toContain('Difficulty Easy');
    expect(listHighScoresMock).toHaveBeenCalledWith('colour-game', null);
  });
});
