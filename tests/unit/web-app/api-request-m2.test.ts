import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, requestWithoutBody } from '../../../apps/web/src/api/api-request.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubFetch(response: Response): ReturnType<typeof vi.fn> {
  const fetchSpy = vi.fn(() => Promise.resolve(response));
  vi.stubGlobal('fetch', fetchSpy);
  return fetchSpy;
}

describe('api/api-request M2', () => {
  it('api_api-request_sends_a_delete_without_a_body_or_success_body', async () => {
    const fetchSpy = stubFetch(new Response(null, { status: 204 }));
    await expect(
      requestWithoutBody({
        method: 'DELETE',
        path: '/api/games/number-game/slots/1/saves/123e4567-e89b-12d3-a456-426614174000',
      }),
    ).resolves.toBeUndefined();
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/games/number-game/slots/1/saves/123e4567-e89b-12d3-a456-426614174000',
      { method: 'DELETE', headers: {} },
    );
  });

  it('api_api-request_rejects_a_failed_delete_with_api_error', async () => {
    stubFetch(
      Response.json(
        { error: 'save-gone', message: 'The game has ended or was deleted' },
        { status: 410 },
      ),
    );
    await expect(
      requestWithoutBody({
        method: 'DELETE',
        path: '/api/games/number-game/slots/1/saves/123e4567-e89b-12d3-a456-426614174000',
      }),
    ).rejects.toEqual(new ApiError(410, 'save-gone', 'The game has ended or was deleted', null));
  });
});
