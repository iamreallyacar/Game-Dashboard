// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  listHighScores,
  listPersonalBests,
  listPlayerIds,
} from '../../apps/web/src/api/game-server-api.js';
import GameLeaderboard from '../../apps/web/src/components/GameLeaderboard.svelte';
import { colourGameBrowserModule } from '../../apps/web/src/games/colour-game/colour-game-module.js';

vi.mock('../../apps/web/src/api/game-server-api.js', () => ({
  listHighScores: vi.fn(),
  listPersonalBests: vi.fn(),
  listPlayerIds: vi.fn(),
}));

const listHighScoresMock = vi.mocked(listHighScores);
const listPersonalBestsMock = vi.mocked(listPersonalBests);
const listPlayerIdsMock = vi.mocked(listPlayerIds);

beforeEach(() => {
  listHighScoresMock.mockReset();
  listPersonalBestsMock.mockReset();
  listPlayerIdsMock.mockReset();
  listHighScoresMock.mockResolvedValue([]);
  listPersonalBestsMock.mockResolvedValue([]);
  listPlayerIdsMock.mockResolvedValue(['Sam']);
});

afterEach(cleanup);

describe('components/GameLeaderboard.svelte M11', () => {
  it('components_GameLeaderboard_offers_all_easy_normal_and_hard_for_the_colour_game_and_reloads_on_a_preset', async () => {
    render(GameLeaderboard, { props: { game: colourGameBrowserModule } });
    expect(await screen.findByText(/No finished games yet/)).toBeTruthy();
    const filter = screen.getByLabelText('Show');
    expect([...filter.querySelectorAll('option')].map((option) => option.textContent)).toEqual([
      'All',
      'Easy',
      'Normal',
      'Hard',
    ]);
    await fireEvent.change(filter, { target: { value: 'hard' } });
    expect(listHighScoresMock).toHaveBeenCalledWith('colour-game', 'hard');
  });

  it('components_GameLeaderboard_loads_a_picked_players_colour_game_personal_bests', async () => {
    listPersonalBestsMock.mockResolvedValue([
      {
        playerId: 'Sam',
        score: 2860,
        category: 'normal',
        details: { tilesLeft: 4 },
        finishedAt: '2026-12-03T12:00:00.000Z',
      },
    ]);
    render(GameLeaderboard, { props: { game: colourGameBrowserModule } });
    expect(await screen.findByText(/No finished games yet/)).toBeTruthy();
    await fireEvent.change(screen.getByLabelText('Personal bests of'), {
      target: { value: 'Sam' },
    });
    expect(await screen.findByText(/Normal:/)).toBeTruthy();
    expect(screen.getByText(/2860 points/)).toBeTruthy();
    expect(listPersonalBestsMock).toHaveBeenCalledWith('colour-game', 'Sam');
  });
});
