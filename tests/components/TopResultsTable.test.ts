import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TopResultsTable from '../../apps/web/src/components/TopResultsTable.svelte';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';
import { jsonResponse, stubFetch } from './boundary-stubs.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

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
    const fetchStub = stubFetch(() => jsonResponse({ highScores: RESULTS }));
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
    expect(fetchStub.requests).toHaveLength(1);
    expect(fetchStub.requests[0]?.method).toBe('GET');
    expect(fetchStub.requests[0]?.pathname).toBe('/api/games/number-game/high-scores');
    expect(fetchStub.requests[0]?.searchParams.get('category')).toBeNull();
  });

  it('components_TopResultsTable_shows_the_empty_message_and_an_error_alert', async () => {
    let callCount = 0;
    stubFetch(() => {
      callCount += 1;
      if (callCount === 1) {
        return jsonResponse({ highScores: [] });
      }
      throw new TypeError('network down');
    });
    render(TopResultsTable, { props: { game: numberGameBrowserModule, category: 'hard' } });
    expect(await screen.findByText(/No finished games yet/)).toBeTruthy();
    cleanup();

    render(TopResultsTable, { props: { game: numberGameBrowserModule, category: 'hard' } });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not load the high scores');
  });
});
