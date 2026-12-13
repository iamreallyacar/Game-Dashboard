import { apiErrorBodySchema, deviceIdSchema } from '@local/game-server-api';
import { Type } from 'typebox';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  NetworkError,
  describeError,
  requestJson,
  requestWithoutBody,
} from '../../../apps/web/src/api/api-request.js';

const answerSchema = Type.Object({ value: Type.Number() });

function answerWith(status: number, body: unknown): ReturnType<typeof vi.fn> {
  const fetchSpy = vi.fn(() => Promise.resolve(Response.json(body, { status })));
  vi.stubGlobal('fetch', fetchSpy);
  return fetchSpy;
}

function stubFetch(response: Response): ReturnType<typeof vi.fn> {
  const fetchSpy = vi.fn(() => Promise.resolve(response));
  vi.stubGlobal('fetch', fetchSpy);
  return fetchSpy;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('api/api-request', () => {
  it('api_api-request_sends_json_bodies_and_validated_device_headers', async () => {
    const fetchSpy = answerWith(200, { value: 4 });
    const answer = await requestJson(
      {
        method: 'POST',
        path: '/api/thing',
        body: { a: 1 },
        requestSchema: Type.Object({ a: Type.Number() }),
        deviceId: 'device-aaaa',
      },
      answerSchema,
    );
    expect(answer).toEqual({ value: 4 });
    expect(fetchSpy).toHaveBeenCalledWith('/api/thing', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-device-id': 'device-aaaa' },
      body: '{"a":1}',
    });
    expect(describeError(new Error('shown'))).toBe('shown');
    expect(describeError('plain text')).toBe('plain text');
  });

  it('api_api-request_rejects_invalid_outgoing_bodies_and_device_ids_before_fetch', async () => {
    const fetchSpy = answerWith(200, { value: 4 });
    await expect(
      requestJson(
        {
          method: 'POST',
          path: '/api/thing',
          body: { a: 'one' },
          requestSchema: Type.Object({ a: Type.Number() }),
        },
        answerSchema,
      ),
    ).rejects.toThrow();
    await expect(
      requestJson({ method: 'GET', path: '/api/thing', deviceId: 'bad id!' }, answerSchema),
    ).rejects.toThrow();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(deviceIdSchema).toBeDefined();
    expect(apiErrorBodySchema).toBeDefined();
  });

  it('api_api-request_maps_error_bodies_and_unexpected_failures', async () => {
    answerWith(422, {
      error: 'move-refused',
      message: 'Move refused',
      reason: 'not-a-pair',
    });
    await expect(requestJson({ method: 'GET', path: '/api/thing' }, answerSchema)).rejects.toEqual(
      new ApiError(422, 'move-refused', 'Move refused', 'not-a-pair'),
    );

    const textError = vi.fn(() =>
      Promise.resolve(
        new Response('not json', { status: 500, headers: { 'content-type': 'text/plain' } }),
      ),
    );
    vi.stubGlobal('fetch', textError);
    await expect(
      requestJson({ method: 'GET', path: '/api/thing' }, answerSchema),
    ).rejects.toMatchObject({ status: 500, errorCode: 'unexpected-error' });
  });

  it('api_api-request_rejects_a_malformed_success_body_and_reports_network_failure', async () => {
    answerWith(200, { value: 'four' });
    await expect(
      requestJson({ method: 'GET', path: '/api/thing' }, answerSchema),
    ).rejects.toThrow();
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
    await expect(
      requestJson({ method: 'GET', path: '/api/thing' }, answerSchema),
    ).rejects.toBeInstanceOf(NetworkError);
  });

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
