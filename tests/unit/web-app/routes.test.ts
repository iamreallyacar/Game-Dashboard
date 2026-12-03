import { describe, expect, it } from 'vitest';
import { parseRoute, routePath, type PageRoute } from '../../../apps/web/src/routing/routes.js';

const SAVE_ID = '123e4567-e89b-12d3-a456-426614174000';

describe('routing/routes', () => {
  it('routing_routes_parses_dashboard_game_and_compatibility_paths', () => {
    expect(parseRoute('/')).toEqual({ page: 'dashboard' });
    expect(parseRoute('/games/number-game')).toEqual({ page: 'game', gameId: 'number-game' });
    expect(parseRoute('/games/block-game/')).toEqual({ page: 'game', gameId: 'block-game' });
    for (const path of [
      '/games/number-game/new',
      '/games/number-game/load',
      '/games/number-game/high-scores',
      '/games/block-game/new/',
    ]) {
      const gameId = path.startsWith('/games/number-game') ? 'number-game' : 'block-game';
      expect(parseRoute(path)).toEqual({ page: 'game', gameId });
    }
  });

  it('routing_routes_round_trips_route_path', () => {
    const routes: PageRoute[] = [
      { page: 'dashboard' },
      { page: 'game', gameId: 'number-game' },
      { page: 'game', gameId: 'a game/with slash' },
      { page: 'play', gameId: 'number-game', slotNumber: 2, saveId: SAVE_ID },
    ];
    for (const route of routes) {
      expect(parseRoute(routePath(route))).toEqual(route);
    }
  });

  it('routing_routes_maps_unknown_paths_and_broken_percent_encoding_to_not_found', () => {
    for (const path of [
      '/unknown/path',
      '/games',
      '/games/number-game/other',
      '/games/%E0%A4%A',
      '/players',
    ]) {
      expect(parseRoute(path)).toEqual({ page: 'not-found' });
    }
  });
});
