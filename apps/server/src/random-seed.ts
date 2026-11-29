import { randomInt } from 'node:crypto';

// One range for every new game and room run, so a change cannot leave one route on the old range.
const RANDOM_SEED_LIMIT = 2 ** 32;

export function pickRandomSeed(): number {
  return randomInt(RANDOM_SEED_LIMIT);
}
