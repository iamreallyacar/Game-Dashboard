import Fastify from 'fastify';
import { Type } from 'typebox';
import { HttpError, registerErrorHandler } from '../../../apps/server/src/http-error.js';
import { describe, expect, it } from 'vitest';

describe('http-error', () => {
  it('http-error_formats_http_error_with_and_without_reason', () => {
    expect(new HttpError(404, 'not-found', 'Missing').toBody()).toEqual({
      error: 'not-found',
      message: 'Missing',
    });
    expect(new HttpError(422, 'move-refused', 'Refused', 'not-a-pair').toBody()).toEqual({
      error: 'move-refused',
      message: 'Refused',
      reason: 'not-a-pair',
    });
  });

  it('http-error_maps_validation_and_malformed_json_to_400_invalid_request', async () => {
    const app = Fastify({ logger: false });
    registerErrorHandler(app);
    app.post(
      '/probe',
      { schema: { body: Type.Object({ playerId: Type.String({ minLength: 1 }) }) } },
      () => ({ ok: true }),
    );
    const invalid = await app.inject({ method: 'POST', url: '/probe', body: { playerId: '' } });
    expect(invalid.statusCode).toBe(400);
    expect(invalid.json()).toMatchObject({ error: 'invalid-request' });
    const malformed = await app.inject({
      method: 'POST',
      url: '/probe',
      headers: { 'content-type': 'application/json' },
      body: '{"playerId":',
    });
    expect(malformed.statusCode).toBe(400);
    expect(malformed.json()).toMatchObject({ error: 'invalid-request' });
    await app.close();
  });

  it('http-error_masks_unexpected_errors_as_500_internal_error', async () => {
    const app = Fastify({ logger: false });
    registerErrorHandler(app);
    app.get('/boom', () => {
      throw new Error('database password is hunter2');
    });
    const response = await app.inject({ method: 'GET', url: '/boom' });
    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      error: 'internal-error',
      message: 'Something went wrong on the server',
    });
    expect(response.body).not.toContain('hunter2');
    await app.close();
  });
});
