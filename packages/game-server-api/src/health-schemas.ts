import { Type } from 'typebox';

// Phase 6 stub: the status literal is implemented in Phase 7.
export const healthResponseSchema = Type.Unknown();

export interface HealthResponse {
  readonly status: 'ok';
}
