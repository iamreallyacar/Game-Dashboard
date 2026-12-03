# API Contract

Component: API Contract in `ARCHITECTURE.md`

## MODULES

- `contract-check`: Validates values against any TypeBox contract schema and reports the mismatched path and reason. Public.
- `error-body`: Defines the shared JSON error body schema and type used by every failed API response. Public.
- `request-identifiers`: Defines the shared device header and save identifier schemas used by HTTP requests and browser routes. Public.
- `health-schemas`: Defines the health check response schema and type. Public.
- `player-schemas`: Defines the player ID syntax schema and the player list and create request and response schemas. Public.
- `index`: Re-exports the public schemas, static types, and `checkContractValue` from `@local/game-server-api`. Public.

## PUBLIC INTERFACE

### checkContractValue

Signature: `checkContractValue<Schema extends TSchema>(schema: Schema, value: unknown): ContractCheckResult<Static<Schema>>`
Serves: CON-4, CON-7, SYS-2, SYS-25, SYS-26, SYS-27
Uses: None
Does: Checks `value` against the TypeBox contract `schema` and returns either the typed value or a failure naming the part that does not match.
Edge cases:

- `value` matches `schema` -> returns `{ ok: true, value }` typed as `Static<Schema>`
- Root value fails `schema` (including `null` or `undefined`) -> returns `{ ok: false, problem }` naming `value` and the schema error message
- Nested property fails `schema` -> returns `{ ok: false, problem }` naming the failing JSON pointer path and the schema error message

Errors:

- None -> contract mismatches are returned as `{ ok: false, problem }` and never thrown

### ContractCheckResult

Fields:

- `ok`: `true | false` - whether the value matched the contract schema
- `value`: `T` - present when `ok` is `true`, holding the validated value
- `problem`: `string` - present when `ok` is `false`, naming the failing field path and reason

### ApiErrorBody

Fields:

- `error`: `string` - machine-readable error code from `SYS-26`
- `message`: `string` - human-readable explanation safe to display
- `reason`: `string | undefined` - optional game-rule refusal reason

### DeviceHeaders

Fields:

- `'x-device-id'`: `string` - device identity header, 8 to 64 characters from `A-Z`, `a-z`, `0-9`, and `-`

### HealthResponse

Fields:

- `status`: `'ok'` - health status literal

### CreatePlayerRequest

Fields:

- `playerId`: `string` - proposed player ID matching `playerIdSchema`

### CreatePlayerResponse

Fields:

- `playerId`: `string` - created player ID as stored by the server

### PlayerListResponse

Fields:

- `playerIds`: `string[]` - stored player IDs in list order

## OWNED DATA

### apiErrorBodySchema

```ts
export const apiErrorBodySchema = Type.Object({
  error: Type.String(),
  message: Type.String(),
  reason: Type.Optional(Type.String()),
});
```

Defines the single JSON error shape returned by every failed API response (`SYS-26`).

### deviceIdSchema and deviceHeadersSchema

```ts
export const deviceIdSchema = Type.String({
  minLength: 8,
  maxLength: 64,
  pattern: '^[A-Za-z0-9-]+$',
});

export const deviceHeadersSchema = Type.Object({
  'x-device-id': deviceIdSchema,
});
```

Defines the device identity header rule shared between browser requests and server validation (`SYS-26`).

### saveIdSchema

```ts
export const saveIdSchema = Type.String({
  pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$',
});
```

Defines the lowercase hyphenated UUID route identifier shared by browser play paths and server save routes (`SYS-25`, `SYS-26`).

### healthResponseSchema

```ts
export const healthResponseSchema = Type.Object({
  status: Type.Literal('ok'),
});
```

Defines the JSON body returned by `GET /api/health` (`SYS-27`).

### playerIdSchema and player route schemas

```ts
const PLAYER_ID_PATTERN = '^[\\p{L}\\p{N}_.-]+( [\\p{L}\\p{N}_.-]+)*$';

export const playerIdSchema = Type.String({
  minLength: 1,
  maxLength: 24,
  pattern: PLAYER_ID_PATTERN,
});

export const playerListResponseSchema = Type.Object({
  playerIds: Type.Array(Type.String()),
});

export const createPlayerRequestSchema = Type.Object({
  playerId: playerIdSchema,
});

export const createPlayerResponseSchema = Type.Object({
  playerId: Type.String(),
});
```

Defines the player ID syntax and the request and response bodies for `GET /api/players` and `POST /api/players` (`SYS-2`, `SYS-27`).

Save slot, move, high score, personal best, and game summary schemas are deferred to M2.

## UNIT TESTS

- contract-check: returns ok with the typed value when a value matches a contract schema
- contract-check: returns a failure naming the JSON pointer path for a nested mismatch and `value` for a root or null mismatch
- error-body: accepts `{ error, message }` with or without an optional `reason` and rejects missing required fields or wrong types
- request-identifiers: accepts valid 8 to 64 character `x-device-id` headers and rejects missing, out-of-range, or invalid-character headers
- request-identifiers: accepts lowercase UUID values for `saveIdSchema` and rejects uppercase or non-UUID strings
- health-schemas: accepts `{ status: 'ok' }` and rejects any other status or missing field
- player-schemas: accepts valid 1 to 24 character Unicode player IDs with `_`, `.`, `-`, and single internal spaces, and accepts player list and create response shapes
- player-schemas: rejects empty, leading-space, trailing-space, double-space, over-24-character, or disallowed-symbol player IDs
