import { healthResponseSchema, type HealthResponse } from '@local/game-server-api';
import type { TypedFastify } from '../typed-fastify.js';

export function registerHealthRoutes(app: TypedFastify): void {
  app.get(
    '/api/health',
    { schema: { response: { 200: healthResponseSchema } } },
    (): HealthResponse => ({ status: 'ok' }),
  );
}
