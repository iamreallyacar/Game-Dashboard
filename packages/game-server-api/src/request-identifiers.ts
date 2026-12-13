import { Type, type Static } from 'typebox';

export { saveIdSchema } from './save-slot-schemas.js';

export const deviceIdSchema = Type.String({
  minLength: 8,
  maxLength: 64,
  pattern: '^[A-Za-z0-9-]+$',
});

export const deviceHeadersSchema = Type.Object({
  'x-device-id': deviceIdSchema,
});

export type DeviceHeaders = Static<typeof deviceHeadersSchema>;
