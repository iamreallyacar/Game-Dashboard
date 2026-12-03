// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  listHighScores,
  listPersonalBests,
  listPlayerIds,
} from '../../apps/web/src/api/game-server-api.js';
import GameLeaderboard from '../../apps/web/src/components/GameLeaderboard.svelte';
import { blockGameBrowserModule } from '../../apps/web/src/games/block-game/block-game-module.js';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';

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

describe('components/GameLeaderboard.svelte', () => {
  it('components_GameLeaderboard_shows_all_and_each_category_for_several_categories', async () => {
    render(GameLeaderboard, { props: { game: numberGameBrowserModule } });
    expect(await screen.findByText(/No finished games yet/)).toBeTruthy();
    const filter = screen.getByLabelText('Show');
    expect([...filter.querySelectorAll('option')].map((option) => option.textContent)).toEqual([
      'All',
      'Easy',
      'Normal',
      'Hard',
    ]);
    await fireEvent.change(filter, { target: { value: 'hard' } });
    expect(listHighScoresMock).toHaveBeenCalledWith('number-game', 'hard');
  });

  it('components_GameLeaderboard_shows_no_filter_for_one_category_and_loads_personal_bests', async () => {
    render(GameLeaderboard, { props: { game: blockGameBrowserModule } });
    expect(await screen.findByText(/No finished games yet/)).toBeTruthy();
    expect(screen.queryByLabelText('Show')).toBeNull();
    expect(listHighScoresMock).toHaveBeenCalledWith('block-game', 'standard');

    const playerSelect = screen.getByLabelText('Personal bests of');
    await fireEvent.change(playerSelect, { target: { value: 'Sam' } });
    expect(await screen.findByText(/Sam has no finished games yet/)).toBeTruthy();
    expect(listPersonalBestsMock).toHaveBeenCalledWith('block-game', 'Sam');
  });

  it('components_GameLeaderboard_shows_a_player_list_error_while_the_table_keeps_working', async () => {
    listPlayerIdsMock.mockRejectedValueOnce(new Error('network down'));
    render(GameLeaderboard, { props: { game: numberGameBrowserModule } });
    expect(await screen.findByText(/No finished games yet/)).toBeTruthy();
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not load the player IDs',
    );
  });
});
