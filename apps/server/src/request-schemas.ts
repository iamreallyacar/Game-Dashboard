import { saveIdSchema } from '@local/game-server-api';
import { Type } from 'typebox';

export { deviceHeadersSchema } from '@local/game-server-api';

export const gameParamsSchema = Type.Object({ gameId: Type.String() });

export const slotParamsSchema = Type.Object({
  gameId: Type.String(),
  slotNumber: Type.Integer({ minimum: 1 }),
});

export const saveParamsSchema = Type.Object({
  gameId: Type.String(),
  slotNumber: Type.Integer({ minimum: 1 }),
  saveId: saveIdSchema,
});
