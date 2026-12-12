// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listPersonalBests } from '../../apps/web/src/api/game-server-api.js';
import PersonalBestsList from '../../apps/web/src/components/PersonalBestsList.svelte';
import { colourGameBrowserModule } from '../../apps/web/src/games/colour-game/colour-game-module.js';

vi.mock('../../apps/web/src/api/game-server-api.js', () => ({
  listPersonalBests: vi.fn(),
}));

const listPersonalBestsMock = vi.mocked(listPersonalBests);

beforeEach(() => {
  listPersonalBestsMock.mockReset();
  listPersonalBestsMock.mockResolvedValue([
    {
      playerId: 'Sam',
      score: 1200,
      category: 'easy',
      details: { tilesLeft: 37 },
      finishedAt: '2026-12-01T12:00:00.000Z',
    },
    {
      playerId: 'Sam',
      score: 2860,
      category: 'normal',
      details: { tilesLeft: 4 },
      finishedAt: '2026-12-03T12:00:00.000Z',
    },
    {
      playerId: 'Sam',
      score: 5000,
      category: 'hard',
      details: { tilesLeft: 37 },
      finishedAt: '2026-12-05T12:00:00.000Z',
    },
  ]);
});

afterEach(cleanup);

describe('components/PersonalBestsList.svelte M11', () => {
  it('components_PersonalBestsList_renders_sams_best_colour_game_result_for_easy_normal_and_hard_in_order', async () => {
    render(PersonalBestsList, { props: { game: colourGameBrowserModule, playerId: 'Sam' } });
    expect(await screen.findByText(/Easy:/)).toBeTruthy();
    const items = document.querySelectorAll('.personal-bests li');
    expect(items).toHaveLength(3);
    expect(items[0]?.textContent).toContain('Easy:');
    expect(items[0]?.textContent).toContain('1200 points');
    expect(items[0]?.textContent).toContain('Tiles left 37, Difficulty Easy');
    expect(items[0]?.textContent).toContain('12/1/2026');
    expect(items[1]?.textContent).toContain('Normal:');
    expect(items[1]?.textContent).toContain('2860 points');
    expect(items[1]?.textContent).toContain('Tiles left 4, Difficulty Normal');
    expect(items[1]?.textContent).toContain('12/3/2026');
    expect(items[2]?.textContent).toContain('Hard:');
    expect(items[2]?.textContent).toContain('5000 points');
    expect(items[2]?.textContent).toContain('Tiles left 37, Difficulty Hard');
    expect(items[2]?.textContent).toContain('12/5/2026');
    expect(listPersonalBestsMock).toHaveBeenCalledWith('colour-game', 'Sam');
  });
});
