import { Type, type Static } from 'typebox';

export { saveIdSchema } from './save-slot-schemas.js';

// Phase 6 stub: the precise 8 to 64 character rule is implemented in Phase 7.
export const deviceIdSchema = Type.String();

export const deviceHeadersSchema = Type.Object({
  'x-device-id': deviceIdSchema,
});

export type DeviceHeaders = Static<typeof deviceHeadersSchema>;
