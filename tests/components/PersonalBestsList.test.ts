import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PersonalBestsList from '../../apps/web/src/components/PersonalBestsList.svelte';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';
import { jsonResponse, stubFetch } from './boundary-stubs.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const RESULT = (category: string, stage: number, score: number) => ({
  playerId: 'Sam',
  score,
  category,
  details: { stage, difficulty: category },
  finishedAt: '2026-12-03T12:00:00.000Z',
});

describe('components/PersonalBestsList.svelte', () => {
  it('components_PersonalBestsList_renders_one_result_per_category_in_order', async () => {
    const fetchStub = stubFetch(() =>
      jsonResponse({
        personalBests: [RESULT('easy', 2, 10), RESULT('normal', 6, 840), RESULT('hard', 8, 90)],
      }),
    );
    render(PersonalBestsList, { props: { game: numberGameBrowserModule, playerId: 'Sam' } });
    expect(await screen.findByText(/Easy:/)).toBeTruthy();
    expect(screen.getByText(/Normal:/)).toBeTruthy();
    expect(screen.getByText(/Hard:/)).toBeTruthy();
    expect(screen.getByText(/10 points/)).toBeTruthy();
    expect(screen.getByText(/840 points/)).toBeTruthy();
    expect(screen.getByText(/90 points/)).toBeTruthy();
    expect(screen.getByText(/Stage 2, Difficulty Easy/)).toBeTruthy();
    expect(screen.getByText(/Stage 6, Difficulty Normal/)).toBeTruthy();
    expect(screen.getByText(/Stage 8, Difficulty Hard/)).toBeTruthy();
    expect(screen.getAllByText(/12\/3\/2026/)).toHaveLength(3);
    expect(fetchStub.requests).toHaveLength(1);
    expect(fetchStub.requests[0]).toMatchObject({
      method: 'GET',
      pathname: '/api/games/number-game/personal-bests/Sam',
    });
  });

  it('components_PersonalBestsList_shows_the_empty_message_and_an_error_alert', async () => {
    let callCount = 0;
    stubFetch(() => {
      callCount += 1;
      if (callCount === 1) {
        return jsonResponse({ personalBests: [] });
      }
      throw new TypeError('network down');
    });
    render(PersonalBestsList, { props: { game: numberGameBrowserModule, playerId: 'Sam' } });
    expect(await screen.findByText(/Sam has no finished games yet/)).toBeTruthy();
    cleanup();

    render(PersonalBestsList, { props: { game: numberGameBrowserModule, playerId: 'Sam' } });
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not load personal bests',
    );
  });
});
