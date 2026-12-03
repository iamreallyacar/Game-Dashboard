import { describe, expect, it } from 'vitest';
import { parseRoute, routePath } from '../../../apps/web/src/routing/routes.js';

const SAVE_ID = '0f8fad5b-d9cb-469f-a165-70867728950e';

describe('routing/routes M2', () => {
  it('routing_routes_parses_a_play_path_and_maps_a_slot_only_path_to_outdated', () => {
    expect(parseRoute(`/games/number-game/slots/2/saves/${SAVE_ID}`)).toEqual({
      page: 'play',
      gameId: 'number-game',
      slotNumber: 2,
      saveId: SAVE_ID,
    });
    expect(routePath({ page: 'play', gameId: 'number-game', slotNumber: 2, saveId: SAVE_ID })).toBe(
      `/games/number-game/slots/2/saves/${SAVE_ID}`,
    );
    expect(parseRoute('/games/number-game/slots/2')).toEqual({
      page: 'outdated-play-link',
      gameId: 'number-game',
    });
  });

  it('routing_routes_maps_invalid_play_paths_to_not_found', () => {
    for (const path of [
      '/games/number-game/slots/0/saves/' + SAVE_ID,
      '/games/number-game/slots/2/saves/0F8FAD5B-D9CB-469F-A165-70867728950E',
      '/games/number-game/slots/two/saves/' + SAVE_ID,
      '/other/path',
      '/games/%E0%A4%A/slots/1/saves/' + SAVE_ID,
    ]) {
      expect(parseRoute(path), path).toEqual({ page: 'not-found' });
    }
  });
});
