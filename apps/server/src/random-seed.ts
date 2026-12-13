import { randomInt } from 'node:crypto';

const RANDOM_SEED_LIMIT = 2 ** 32;

export function pickRandomSeed(): number {
  return randomInt(RANDOM_SEED_LIMIT);
}
