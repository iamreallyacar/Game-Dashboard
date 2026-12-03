import Fastify from 'fastify';
import { deviceHeadersSchema, saveParamsSchema } from '../../../apps/server/src/request-schemas.js';
import { registerErrorHandler } from '../../../apps/server/src/http-error.js';
import { describe, expect, it } from 'vitest';

const VALID_SAVE_ID = '123e4567-e89b-12d3-a456-426614174000';

async function makeProbeApp() {
  const app = Fastify({ logger: false });
  registerErrorHandler(app);
  app.post(
    '/probe/:gameId/:slotNumber/:saveId',
    { schema: { headers: deviceHeadersSchema, params: saveParamsSchema } },
    () => ({ ok: true }),
  );
  return app;
}

describe('request-schemas', () => {
  it('request-schemas_accepts_a_valid_device_header_and_save_params', async () => {
    const app = await makeProbeApp();
    const response = await app.inject({
      method: 'POST',
      url: `/probe/number-game/1/${VALID_SAVE_ID}`,
      headers: { 'x-device-id': 'device-aaaa' },
    });
    expect(response.statusCode).toBe(200);
    await app.close();
  });

  it('request-schemas_rejects_a_missing_or_malformed_device_header_with_400', async () => {
    const app = await makeProbeApp();
    for (const headers of [{}, { 'x-device-id': 'short' }, { 'x-device-id': 'bad id!' }]) {
      const response = await app.inject({
        method: 'POST',
        url: `/probe/number-game/1/${VALID_SAVE_ID}`,
        headers,
      });
      expect(response.statusCode).toBe(400);
      expect(response.json()).toMatchObject({ error: 'invalid-request' });
    }
    await app.close();
  });

  it('request-schemas_rejects_a_non_lowercase_uuid_save_id_with_400', async () => {
    const app = await makeProbeApp();
    for (const saveId of [VALID_SAVE_ID.toUpperCase(), 'not-a-uuid']) {
      const response = await app.inject({
        method: 'POST',
        url: `/probe/number-game/1/${saveId}`,
        headers: { 'x-device-id': 'device-aaaa' },
      });
      expect(response.statusCode).toBe(400);
      expect(response.json()).toMatchObject({ error: 'invalid-request' });
    }
    await app.close();
  });
});
