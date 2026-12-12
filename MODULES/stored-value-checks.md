# Stored Value Checks

Component: Stored Value Checks in `ARCHITECTURE.md`

## MODULES

- `stored-values`: Reads stored JSON objects, finds unexpected fields, checks whole-number limits, and defines the shared stored format upgrade type. Public.
- `index`: Re-exports the public functions and the `StoredFormatUpgrade` type from `@local/stored-values`. Public.

## PUBLIC INTERFACE

### readStoredFields

Signature: `readStoredFields(value: unknown): Map<string, unknown> | null`
Serves: CON-8, CON-9, CON-16, SYS-8, SYS-28, SYS-29, SYS-30
Uses: None
Does: Returns the own enumerable fields of a stored JSON object as a map, or `null` when the value is not a plain object.
Edge cases:

- Value is an object with fields -> returns a new `Map` in insertion order
- Value is an array -> returns `null`, because an array is not a stored game object
- Value is `null`, a primitive, or a function -> returns `null`
- Object has a field named like a built-in property such as `constructor` -> returned as a map entry, so it cannot be mistaken for a real property

Errors:

- None -> every bad value is reported as `null`

### findUnknownField

Signature: `findUnknownField(fields: ReadonlyMap<string, unknown>, knownNames: readonly string[]): string | null`
Serves: CON-8, CON-9, CON-16, SYS-8, SYS-30
Uses: None
Does: Returns the first stored field name that is not in `knownNames`, or `null` when every field is known.
Edge cases:

- Every field is known -> returns `null`
- Empty field map -> returns `null`
- An unexpected field is present -> returns its name, so the game can report the stored value as broken

Errors:

- None

### isWholeNumberAtLeast

Signature: `isWholeNumberAtLeast(value: unknown, minimum: number): value is number`
Serves: CON-8, CON-9, CON-16, SYS-8, SYS-28, SYS-29, SYS-30
Uses: None
Does: Reports whether `value` is a safe integer greater than or equal to `minimum` and narrows its type to `number`.
Edge cases:

- Value equals `minimum` -> returns `true`
- Value is a safe integer above `minimum` -> returns `true`
- Value is below `minimum`, a fraction, `NaN`, `Infinity`, a numeric string, `null`, or `undefined` -> returns `false`

Errors:

- None

### StoredFormatUpgrade

Signature: `type StoredFormatUpgrade = (stored: unknown) => unknown`
Serves: CON-8, CON-9, SYS-8, SYS-30
Uses: None
Does: Names one step that turns a stored value written in one format version into the next version, so a game can keep an append-only upgrade list.
Edge cases:

- Function receives the stored value and returns the upgraded value -> the caller orders the steps by version
- Function throws -> the caller reports the stored value as broken rather than using a partial upgrade

Errors:

- None at the type level -> an upgrade's own error propagates to the caller

## OWNED DATA

None. This component holds no persistent data and no game-specific fields.

## UNIT TESTS

- stored-values: reads a stored object into a field map, preserves insertion order, keeps a field named like a built-in property such as `constructor`, and treats arrays, null, functions, and primitives as not an object
- stored-values: finds the first unknown field name and returns null when the object is empty or every field is known
- stored-values: accepts a whole number equal to or above the minimum and rejects fractions, negatives, unsafe integers, numeric strings, NaN, Infinity, null, and undefined
- stored-values: an upgrade function receives the stored value and returns the next format, and its error propagates to the caller
