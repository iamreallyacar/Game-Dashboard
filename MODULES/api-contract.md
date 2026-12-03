# API Contract

Component: API Contract in `ARCHITECTURE.md`

## MODULES

- `contract-check`: Validates values against any TypeBox contract schema and reports the mismatched path and reason. Public.
- `error-body`: Defines the shared JSON error body schema and type used by every failed API response. Public.
- `request-identifiers`: Defines the shared device header and save identifier schemas used by HTTP requests and browser routes. Public.
- `health-schemas`: Defines the health check response schema and type. Public.
- `player-schemas`: Defines the player ID syntax schema and the player list and create request and response schemas. Public.
- `save-slot-schemas`: Defines the save identifier, slot list, start game request, and opened save shapes. Public.
- `move-schemas`: Defines the numbered move request and the applied or game over move answer shapes. Public.
- `game-summary-schemas`: Defines the summary and summary details shapes shared by save slots and results. Public.
- `high-score-schemas`: Defines the single-player result shape and the high score and personal best answer shapes. Public.
- `index`: Re-exports the public schemas, static types, and `checkContractValue` from `@local/game-server-api`. Public.

## PUBLIC INTERFACE

### checkContractValue

Signature: `checkContractValue<Schema extends TSchema>(schema: Schema, value: unknown): ContractCheckResult<Static<Schema>>`
Serves: CON-4, CON-7, SYS-2, SYS-25, SYS-26, SYS-27, SYS-28, SYS-29, SYS-30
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

### SlotListing

Fields:

- `slotNumber`: `number` - slot index from 1 to the configured slot count
- `save`: `null | ReadableSlotSave | BrokenSlotSave` - absent save, a readable save summary, or a save that cannot be read

### ReadableSlotSave

Fields:

- `saveId`: `string` - lowercase hyphenated UUID naming one game in the slot
- `playerId`: `string` - player whose game is saved
- `lastPlayedAt`: `string` - ISO 8601 time of the last start or accepted move
- `summary`: `GameSummary` - score, category, and game details read from the stored state

### BrokenSlotSave

Fields:

- `saveId`: `string` - lowercase hyphenated UUID naming the unreadable save so it can still be deleted
- `playerId`: `string` - player stored with the save
- `lastPlayedAt`: `string` - ISO 8601 time stored with the save
- `broken`: `true` - marks a save whose stored game state cannot be read

### StartGameRequest

Fields:

- `playerId`: `string` - existing player ID matching `playerIdSchema`
- `options`: `unknown` - game-specific new game options checked by the game rules

### OpenedSave

Fields:

- `saveId`: `string` - lowercase hyphenated UUID naming this game in the slot
- `slotNumber`: `number` - slot index from 1 to the configured slot count
- `playerId`: `string` - player whose game is open
- `lastPlayedAt`: `string` - ISO 8601 time of the last start or accepted move
- `moveCount`: `number` - number of applied moves, which is the number the next move carries
- `state`: `unknown` - game-specific stored state checked by the owning game rules

### MoveRequest

Fields:

- `move`: `unknown` - game-specific move checked by the owning game rules
- `moveNumber`: `number` - whole number from 0, counting applied moves for this save

### MoveResponse

Fields:

- `gameOver`: `boolean` - whether the applied move ended the game
- `result`: `GameResult` - present when `gameOver` is `true`, holding the recorded result

### GameSummary

Fields:

- `score`: `number` - score shown beside a save slot or result
- `category`: `string` - category identifier used for filtering and personal bests
- `details`: `SummaryDetails` - game-specific labelled facts such as stage or lines cleared

### SummaryDetails

Fields:

- Keys are field names; values are `string | number` - plain JSON facts the owning game reads

### GameResult

Fields:

- `playerId`: `string` - the one player named on the result
- `score`: `number` - final score
- `category`: `string` - category identifier declared by the game
- `details`: `SummaryDetails` - game-specific facts such as stage and difficulty
- `finishedAt`: `string` - ISO 8601 finish time

### HighScoresResponse

Fields:

- `highScores`: `GameResult[]` - readable results best first

### PersonalBestsResponse

Fields:

- `personalBests`: `GameResult[]` - one best readable result per category for one player

### HighScoresQuery

Fields:

- `category`: `string | undefined` - optional category filter; omitted means every category
- `limit`: `number | undefined` - optional result limit from 1 to 100; omitted means 20

### PersonalBestsParams

Fields:

- `gameId`: `string` - game identifier route segment
- `playerId`: `string` - player ID matching `playerIdSchema`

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

### saveIdSchema

```ts
export const saveIdSchema = Type.String({
  pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$',
});
```

Defines the lowercase hyphenated UUID route identifier shared by browser play paths, save routes, and slot listings (`SYS-25`, `SYS-28`).

### slotListResponseSchema, startGameRequestSchema, and openedSaveResponseSchema

```ts
const readableSlotSaveSchema = Type.Object(
  {
    saveId: saveIdSchema,
    playerId: Type.String(),
    lastPlayedAt: Type.String(),
    summary: gameSummarySchema,
  },
  { additionalProperties: false },
);

const brokenSlotSaveSchema = Type.Object(
  {
    saveId: saveIdSchema,
    playerId: Type.String(),
    lastPlayedAt: Type.String(),
    broken: Type.Literal(true),
  },
  { additionalProperties: false },
);

export const slotListResponseSchema = Type.Object({
  slots: Type.Array(
    Type.Object(
      {
        slotNumber: Type.Integer(),
        save: Type.Union([readableSlotSaveSchema, brokenSlotSaveSchema, Type.Null()]),
      },
      { additionalProperties: false },
    ),
  ),
});

export const startGameRequestSchema = Type.Object({
  playerId: playerIdSchema,
  options: Type.Unknown(),
});

export const openedSaveResponseSchema = Type.Object({
  saveId: saveIdSchema,
  slotNumber: Type.Integer(),
  playerId: Type.String(),
  lastPlayedAt: Type.String(),
  moveCount: Type.Integer({ minimum: 0 }),
  state: Type.Unknown(),
});
```

Defines the slot list with empty, readable, and broken saves, the start request, and the started or opened save answer (`SYS-3`, `SYS-4`, `SYS-8`, `SYS-28`). The slot save variants and the move answer variants are exclusive, so a broken save can never also carry a summary and a non-game-over answer can never also carry a result.

### moveRequestSchema and moveResponseSchema

```ts
export const moveRequestSchema = Type.Object(
  {
    move: Type.Unknown(),
    moveNumber: Type.Integer({ minimum: 0 }),
  },
  { additionalProperties: false },
);

export const moveResponseSchema = Type.Union([
  Type.Object({ gameOver: Type.Literal(false) }, { additionalProperties: false }),
  Type.Object(
    { gameOver: Type.Literal(true), result: gameResultSchema },
    { additionalProperties: false },
  ),
]);
```

Defines the numbered move request and the applied or game over answer, including the one recorded result (`SYS-29`).

### summaryDetailsSchema and gameSummarySchema

```ts
export const summaryDetailsSchema = Type.Record(
  Type.String(),
  Type.Union([Type.String(), Type.Number()]),
);

export const gameSummarySchema = Type.Object({
  score: Type.Number(),
  category: Type.String(),
  details: summaryDetailsSchema,
});
```

Defines the shared summary facts shown beside saves and results, while each game checks its own detail fields (`SYS-3`, `SYS-8`, `SYS-9`, `SYS-30`).

### gameResultSchema, highScoresResponseSchema, and personalBestsResponseSchema

```ts
export const gameResultSchema = Type.Object({
  playerId: Type.String(),
  score: Type.Number(),
  category: Type.String(),
  details: summaryDetailsSchema,
  finishedAt: Type.String(),
});

export const highScoresResponseSchema = Type.Object({
  highScores: Type.Array(gameResultSchema),
});

export const personalBestsResponseSchema = Type.Object({
  personalBests: Type.Array(gameResultSchema),
});
```

Defines the application result boundary, where every result names exactly one player, and the two ranked answer shapes (`SYS-9`, `SYS-29`, `SYS-30`). The legacy multi-player reading rule is stated in `SYS-30`.

### highScoresQuerySchema and personalBestsParamsSchema

```ts
export const highScoresQuerySchema = Type.Object({
  category: Type.Optional(Type.String()),
  limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
});

export const personalBestsParamsSchema = Type.Object({
  gameId: Type.String(),
  playerId: playerIdSchema,
});
```

Defines the high score query with its optional category and 1-to-100 limit, and the personal best route parameters with the shared player ID syntax (`SYS-9`, `SYS-30`). The server applies the default limit of 20 after this check.

## UNIT TESTS

- contract-check: returns ok with the typed value when a value matches a contract schema
- contract-check: returns a failure naming the JSON pointer path for a nested mismatch and `value` for a root or null mismatch
- error-body: accepts `{ error, message }` with or without an optional `reason` and rejects missing required fields or wrong types
- request-identifiers: accepts valid 8 to 64 character `x-device-id` headers and rejects missing, out-of-range, or invalid-character headers
- request-identifiers: accepts lowercase UUID values for `saveIdSchema` and rejects uppercase or non-UUID strings
- health-schemas: accepts `{ status: 'ok' }` and rejects any other status or missing field
- player-schemas: accepts valid 1 to 24 character Unicode player IDs with `_`, `.`, `-`, and single internal spaces, and accepts player list and create response shapes
- player-schemas: rejects empty, leading-space, trailing-space, double-space, over-24-character, or disallowed-symbol player IDs
- save-slot-schemas: accepts an empty slot, a readable slot with a summary, and a broken slot marked `broken: true` without a summary
- save-slot-schemas: accepts a valid start request with `playerId` and `options`, and a valid opened save with its save ID, slot, player, last played time, move count, and state
- save-slot-schemas: rejects a broken slot that also carries a summary, a slot save missing `saveId` or `lastPlayedAt`, a start request missing `playerId` or `options`, and an opened save missing `moveCount` or `saveId`
- move-schemas: accepts an applied answer with `gameOver: false` and a game over answer with one result, and rejects a game over answer missing `result`, a `gameOver: false` answer carrying `result`, or a request missing `moveNumber`
- game-summary-schemas: accepts a numeric score with string or number details and rejects a non-numeric score, missing category, or a detail value that is not a string or number
- high-score-schemas: accepts a result naming one `playerId` and rejects a result that uses `playerIds` or omits `finishedAt`
- high-score-schemas: accepts ranked high score and personal best answer lists and rejects a missing list field
- high-score-schemas: accepts a query with no category and no limit, a known category, and a limit from 1 to 100, and rejects a limit below 1, above 100, or not a whole number; accepts personal best parameters with a valid player ID and rejects an invalid one
