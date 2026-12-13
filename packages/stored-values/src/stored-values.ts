export type StoredFormatUpgrade = (stored: unknown) => unknown;

export function readStoredFields(value: unknown): Map<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }
  return new Map<string, unknown>(Object.entries(value));
}

export function findUnknownField(
  fields: ReadonlyMap<string, unknown>,
  knownNames: readonly string[],
): string | null {
  for (const name of fields.keys()) {
    if (!knownNames.includes(name)) {
      return name;
    }
  }
  return null;
}

export function isWholeNumberAtLeast(value: unknown, minimum: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= minimum;
}
