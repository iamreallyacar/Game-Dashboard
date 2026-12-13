import { checkContractValue, deviceIdSchema } from '@local/game-server-api';

const DEVICE_ID_STORAGE_KEY = 'game-dashboard.device-id';
const DEVICE_ID_BYTE_COUNT = 16;
const DEVICE_ID_PATTERN = /^[0-9a-f]{32}$/;

export function getDeviceId(storage: Storage = window.localStorage): string {
  const storedId = storage.getItem(DEVICE_ID_STORAGE_KEY);
  if (
    storedId !== null &&
    DEVICE_ID_PATTERN.test(storedId) &&
    checkContractValue(deviceIdSchema, storedId).ok
  ) {
    return storedId;
  }
  const randomBytes = crypto.getRandomValues(new Uint8Array(DEVICE_ID_BYTE_COUNT));
  const newId = Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  storage.setItem(DEVICE_ID_STORAGE_KEY, newId);
  return newId;
}
