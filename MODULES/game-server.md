# Game Server

Component: Game Server in `ARCHITECTURE.md`

## MODULES

- `config`: Reads and validates `HOST`, `PORT`, `DATA_DIR`, and `SAVE_SLOTS_PER_GAME` from environment variables with documented defaults. Public.
- `database/open-database`: Creates a missing data folder, verifies writability, opens the SQLite database file or an in-memory database, and runs migrations. Public.
- `database/migrations`: Runs append-only SQLite schema migrations up to the current version and rejects newer database versions. Private.
- `database/fold-player-id`: Folds a player ID to lowercase for Unicode case-insensitive uniqueness checks. Private.
- `database/row-values`: Reads typed text, integer, and change-count values from `node:sqlite` rows without silent defaults. Private.
- `database/run-in-transaction`: Executes synchronous SQLite statements inside an atomic transaction with rollback on failure. Private.
- `database/players-store`: Persists, lists, and looks up canonical player IDs in SQLite without regard to letter case. Public.
- `database/save-slots-store`: Persists, lists, finds, updates, and deletes one save per game and slot, keyed by save identifier. Public.
- `database/high-scores-store`: Inserts finished results with their player rows, streams ranked rows joined to their first player for the leaderboard, and reads personal best rows back. Public.
- `http-error`: Defines `HttpError` and registers the shared JSON error handler mapping validation, parse, client, and unexpected errors to `ApiErrorBody`. Public.
- `typed-fastify`: Exports the `TypedFastify` type alias combining `FastifyInstance` with `TypeBoxTypeProvider`. Public.
- `request-schemas`: Exports the game, slot, and save route parameter schemas and re-exports the shared device header and high score query schemas for the routes that need them. Public.
- `games/game-registry`: Defines the saved-game interface, validates game options and moves, reads and stores game states, and holds games in one registry. Public.
- `games/number-game`: Adapts the Number Game rules to the saved-game interface with its options, moves including Reshuffle, categories, and stored upgrades. Public.
- `games/block-game`: Adapts the Block Game rules to the saved-game interface with its options, moves, category, and stored upgrades. Public.
- `games/colour-game`: Adapts the Colour Game rules to the saved-game interface with its difficulty options, pop move schema, categories, stored state, and stored upgrades. Public.
- `games/create-game-registry`: Builds the server game registry containing the Number Game, Block Game, and Colour Game. Public.
- `games/stored-format`: Orders stored format upgrades and derives each game's current stored version. Private.
- `games/read-stored-json`: Reads stored state and summary JSON, upgrades and checks it, reports a broken save as an API error, and reports broken summary details as a non-HTTP error the high score route can omit. Private.
- `random-seed`: Picks a random seed for a new game from one shared range. Private.
- `routes/request-lookups`: Looks up the game, slot, save, and player named by a request and throws the matching error. Private.
- `routes/health-routes`: Registers `GET /api/health` returning `{"status":"ok"}`. Public.
- `routes/player-routes`: Registers `GET /api/players` and `POST /api/players` with API Contract validation and duplicate detection. Public.
- `routes/save-slot-routes`: Registers the slot list, start game, open save, and delete save routes, including the per-slot broken save marker. Public.
- `routes/move-routes`: Registers the numbered move route with device lock, repeat, out-of-order, broken save, and game over result handling. Public.
- `routes/high-score-routes`: Registers the high score and personal best routes, omits unreadable results before limiting, and names one player per result. Public.
- `routes/web-app-routes`: Serves built browser assets and returns `index.html` for non-API `GET` requests while returning JSON `404 not-found` for unknown API paths, non-GET requests, or missing builds. Public.
- `start-game-server`: Reads the release settings, opens the database, builds the app, listens, returns a running server handle whose health route answers `GET /api/health`, and builds the shutdown handler for that handle. Public.
- `app`: Wires Fastify with the TypeBox type provider, error handler, stores, routes, and dependencies with no authentication or account checks. Public.
- `index`: Startup entry point that calls `start-game-server`, reports a configuration error, and passes the shutdown signals to the handle's shutdown handler. Private.

M7 changes `HighScoresStore`, `registerHighScoreRoutes`, `start-game-server`, and `index` only as the sections below describe. Every other module already exists and is unchanged by M7.

M8 changes `games/number-game` and `registerMoveRoutes` only as the sections below describe. Every other module already exists and is unchanged by M8.

M9 adds `games/colour-game` and registers it in `createGameRegistry`. The Colour Game has no move in this milestone, so its move schema accepts no value and the move route refuses every Colour Game move as `invalid-move`. Every other module is unchanged by M9.

M10 changes `games/colour-game` only. Its move schema accepts the Colour Game pop move and delegates the rules to the game package, so the existing move and slot routes carry a pop, its refusal, and a game-ending result without new route code. The Colour Game state can hold empty cells after a pop, and every stored state check is unchanged because the game package owns it.

M11 changes no Game Server module internals. The shared high score, personal best, slot, and move routes already distinguish the Colour Game's `easy`, `normal`, and `hard` categories, omit unreadable summary details, list and delete broken saves, return `500 broken-save` on open or move, and move the device lock on a readable open. M11 adds the Colour Game route tests listed below.

## PUBLIC INTERFACE

### readConfig

Signature: `readConfig(env: NodeJS.ProcessEnv): ServerConfig`
Serves: SYS-32, SYS-34, SYS-37
Uses: None
Does: Reads `HOST`, `PORT`, `DATA_DIR`, and `SAVE_SLOTS_PER_GAME` from `env`, applying documented defaults when a variable is unset and trimming surrounding whitespace.
Edge cases:

- All four variables unset -> returns `{ host: '0.0.0.0', port: 3000, dataDir: './data', saveSlotsPerGame: 10 }`
- Valid boundary values (`PORT=1`, `PORT=65535`, `SAVE_SLOTS_PER_GAME=1`, `SAVE_SLOTS_PER_GAME=100`) -> returns the parsed integer settings

Errors:

- Any variable set to an empty or whitespace-only string -> throws `ConfigError` naming the variable
- `PORT` not an integer in 1 to 65535 or `SAVE_SLOTS_PER_GAME` not an integer in 1 to 100 -> throws `ConfigError` naming the variable and its allowed range

### openDatabase

Signature: `openDatabase(dataDir: string): DatabaseSync`
Serves: SYS-33, SYS-34
Uses: None
Does: Creates `dataDir` recursively if missing, verifies the running user can write to it, opens `number-game-dashboard.sqlite` inside `dataDir` with foreign keys and WAL mode enabled, and runs pending migrations.
Edge cases:

- `dataDir` does not yet exist (including nested directories) -> creates the directory and database file and brings schema to the current version
- Database already exists from a previous run -> reopens it with existing players, saves, and high scores preserved and runs only pending migrations

Errors:

- `dataDir` is not writable by the current user -> throws `Error` naming `dataDir` and the running user ID
- Database schema version is newer than supported or a migration fails -> throws `Error` naming the schema version or failed migration

### openInMemoryDatabase

Signature: `openInMemoryDatabase(): DatabaseSync`
Serves: SYS-33
Uses: None
Does: Opens an in-memory SQLite database with foreign keys enabled and runs all schema migrations for isolated tests.
Edge cases:

- Called repeatedly -> returns an independent empty migrated database each time

Errors:

- Migration failure -> throws `Error` naming the failed migration version

### new PlayersStore

Signature: `new PlayersStore(database: DatabaseSync): PlayersStore`
Serves: CON-1, SYS-2, SYS-27, SYS-33
Uses: None
Does: Wraps an open migrated `DatabaseSync` instance for canonical player storage and lookup.
Edge cases:

- Accepts either a file-backed database from `openDatabase` or an in-memory database from `openInMemoryDatabase` -> stores the handle without issuing queries during construction

Errors:

- None

### PlayersStore.listPlayerIds

Signature: `listPlayerIds(): string[]`
Serves: CON-1, SYS-2, SYS-27, SYS-33
Uses: None
Does: Returns all stored player IDs sorted alphabetically by `player_id`.
Edge cases:

- No players stored -> returns `[]`

Errors:

- Unexpected column type in a stored row -> throws `TypeError` naming the column

### PlayersStore.createPlayer

Signature: `createPlayer(playerId: string, createdAt: string): boolean`
Serves: CON-1, SYS-2, SYS-27, SYS-33
Uses: None
Does: Inserts `playerId` with its case-folded `player_key` and `createdAt` timestamp, returning `true` when inserted and `false` when an ID with the same folded key already exists.
Edge cases:

- Same name in different ASCII or non-ASCII letter case (such as `Sam` vs `sam`, `Élodie` vs `élodie`) -> returns `false` without modifying stored players

Errors:

- SQLite storage failure -> propagates the database error without swallowing it

### PlayersStore.findPlayerId

Signature: `findPlayerId(playerId: string): string | null`
Serves: SYS-2, SYS-33
Uses: None
Does: Looks up a stored player ID by its case-folded key and returns the canonical ID as originally created, or `null` if not found.
Edge cases:

- Lookup uses different letter case (ASCII or Unicode) -> returns the stored canonical casing
- Player does not exist -> returns `null`

Errors:

- Unexpected column type in a stored row -> throws `TypeError` naming the column

### new SaveSlotsStore

Signature: `new SaveSlotsStore(database: DatabaseSync): SaveSlotsStore`
Serves: CON-1, SYS-28, SYS-29, SYS-33
Uses: None
Does: Wraps an open migrated `DatabaseSync` instance for one save per game and slot.
Edge cases:

- Accepts a file-backed or in-memory migrated database -> stores the handle without issuing queries during construction

Errors:

- None

### SaveSlotsStore.listSaves

Signature: `listSaves(gameId: string): StoredSave[]`
Serves: CON-1, SYS-3, SYS-8, SYS-28, SYS-32, SYS-33
Uses: None
Does: Returns every stored save for `gameId` ordered by slot number, including saves whose slot is above the configured count.
Edge cases:

- No saves stored for the game -> returns `[]`
- A stored save sits above the configured slot count -> still returned here; the route hides it from the slot list and refuses it as `unknown-slot`

Errors:

- Unexpected column type in a stored row -> throws `TypeError` naming the column

### SaveSlotsStore.findSave

Signature: `findSave(gameId: string, slotNumber: number): StoredSave | null`
Serves: CON-1, SYS-4, SYS-7, SYS-28, SYS-29, SYS-33
Uses: None
Does: Returns the save stored in one game and slot, or `null` when the slot is empty.
Edge cases:

- Empty slot -> returns `null`
- Slot holds a save with a different identifier -> returns that stored save; the route compares identifiers and returns `save-gone`

Errors:

- Unexpected column type in a stored row -> throws `TypeError` naming the column

### SaveSlotsStore.insertSave

Signature: `insertSave(save: StoredSave): boolean`
Serves: CON-1, SYS-3, SYS-28, SYS-33
Uses: None
Does: Inserts one complete save row, returning `true` when inserted and `false` when the game and slot already hold a save.
Edge cases:

- Empty slot -> inserts the save and returns `true`
- Slot already used -> leaves the existing save unchanged and returns `false`

Errors:

- SQLite storage failure -> propagates the database error without swallowing it

### SaveSlotsStore.updateSave

Signature: `updateSave(saveId: string, update: SaveUpdate): void`
Serves: CON-1, SYS-4, SYS-5, SYS-6, SYS-29, SYS-33
Uses: None
Does: Replaces the stored state, state version, device lock, last played time, and move count of the save named by `saveId` after an accepted move.
Edge cases:

- Accepted move -> updates exactly one row, including the new last played time and move count
- Opening a save -> uses `lockSave` instead, so the state and last played time stay unchanged
- Save vanished after it was read -> throws rather than silently updating nothing

Errors:

- No row matches `saveId` -> throws `Error` naming the save ID

### SaveSlotsStore.lockSave

Signature: `lockSave(saveId: string, lockedDeviceId: string): void`
Serves: CON-1, SYS-4, SYS-6, SYS-28
Uses: None
Does: Moves only the device lock of the save named by `saveId`, leaving its state, state version, last played time, and move count unchanged.
Edge cases:

- Opening a readable save on another device -> updates the one lock column and leaves `lastPlayedAt` as it was
- Save vanished after it was read -> throws rather than silently updating nothing

Errors:

- No row matches `saveId` -> throws `Error` naming the save ID

### SaveSlotsStore.deleteSave

Signature: `deleteSave(saveId: string): void`
Serves: CON-1, SYS-7, SYS-8, SYS-29, SYS-33
Uses: None
Does: Deletes only the save named by `saveId`, leaving every other slot and every newer game untouched.
Edge cases:

- Broken or readable save -> both delete the same way
- Save vanished after it was read -> throws rather than silently deleting nothing

Errors:

- No row matches `saveId` -> throws `Error` naming the save ID

### new HighScoresStore

Signature: `new HighScoresStore(database: DatabaseSync): HighScoresStore`
Serves: CON-1, SYS-9, SYS-30, SYS-33
Uses: None
Does: Wraps an open migrated `DatabaseSync` instance for finished results and their player rows.
Edge cases:

- Accepts a file-backed or in-memory migrated database -> stores the handle without issuing queries during construction

Errors:

- None

### HighScoresStore.insertResult

Signature: `insertResult(result: StoredGameResult): void`
Serves: CON-1, SYS-9, SYS-29, SYS-33
Uses: None
Does: Writes one high score row and one player row per player position in a savepoint, so a failure leaves neither behind.
Edge cases:

- One result with one player -> writes one high score row and one player row
- Legacy result naming several players -> writes every player row in its stored order
- Failure while writing player rows -> rolls back the high score row too

Errors:

- No players on the result -> throws `RangeError` without writing anything
- SQLite storage failure -> propagates the database error after rolling back

### HighScoresStore.listTopResults

Signature: `listTopResults(gameId: string, category: string | null, limit?: number): StoredGameResult[]`
Serves: CON-1, SYS-9, SYS-30, SYS-33
Uses: None
Does: Returns stored results for the game and optional category ordered by score descending, earlier finish first, and then insertion order, with every stored player row attached. When `limit` is omitted, returns every stored result. Full reads stay available for store callers and tests; the leaderboard route streams with `iterateTopResults` instead.
Edge cases:

- `category` is `null` -> returns every category
- No results -> returns `[]`
- A stored result has no player rows -> omitted from the returned list, because it cannot be shown as a single-player result
- `limit` given -> returns at most that many rows before any readability filtering

Errors:

- None

### HighScoresStore.iterateTopResults

Signature: `iterateTopResults(gameId: string, category: string | null): IterableIterator<StoredGameResult>`
Serves: CON-1, SYS-8, SYS-9, SYS-30, SYS-33
Uses: None
Does: Streams stored results for the game and optional category in score order, earlier finish first, with one JOIN to the player row at position 0, so the caller can stop as soon as it has enough readable results.
Edge cases:

- `category` is `null` -> yields every category
- No results -> yields nothing
- Legacy result naming several players -> yields its first stored player only, because the application boundary names one player
- Stored result with no player row -> never yielded, because the JOIN needs position 0
- Caller stops early -> the remaining rows are never read and the statement is finalized
- Rows are read lazily, so the first result is available before the whole table is scanned

Errors:

- None

### HighScoresStore.listPlayerResults

Signature: `listPlayerResults(gameId: string, playerId: string): StoredGameResult[]`
Serves: CON-1, SYS-9, SYS-30, SYS-33
Uses: None
Does: Returns every stored result whose first player position belongs to `playerId`, ordered by category, score descending, earlier finish first, and then insertion order.
Edge cases:

- Player is first on a legacy multi-player result -> included
- Player is only later on a legacy multi-player result -> excluded, because the application boundary names the first stored player
- No results -> returns `[]`
- A stored result has no player rows -> omitted from the returned list, because it cannot be shown as a single-player result

Errors:

- None

### HighScoresStore.listPersonalBests

Signature: `listPersonalBests(gameId: string, playerId: string): StoredGameResult[]`
Serves: CON-1, SYS-33
Uses: None
Does: Retained brownfield store query returning the top stored result per category for any stored result naming `playerId` in any position, used only by the legacy `apps/server/src/database/high-scores-store.test.ts` backfill suite. M2 routes use `listPlayerResults`.
Edge cases:

- No results -> returns `[]`

Errors:

- None

### new HttpError

Signature: `new HttpError(statusCode: number, errorCode: string, message: string, reason?: string): HttpError`
Serves: CON-1, SYS-26
Uses: CON-7 (`ApiErrorBody` contract shape)
Does: Creates an expected HTTP error carrying the status code, machine-readable error code, displayable message, and optional rule-refusal reason.
Edge cases:

- `reason` omitted -> leaves `reason` as `undefined`

Errors:

- None

### HttpError.toBody

Signature: `toBody(): ApiErrorBody`
Serves: CON-1, SYS-26
Uses: CON-7 (`ApiErrorBody` contract shape)
Does: Serializes an `HttpError` into `{ error, message }` and includes `reason` only when defined.
Edge cases:

- `reason` is `undefined` -> returns `{ error, message }` with no `reason` property
- `reason` is provided -> returns `{ error, message, reason }`

Errors:

- None

### registerErrorHandler

Signature: `registerErrorHandler(app: FastifyInstance): void`
Serves: CON-1, SYS-26
Uses: CON-7 (`ApiErrorBody` contract shape)
Does: Installs the Fastify error handler so every failed API request returns the single `ApiErrorBody` JSON shape and hides unexpected internal error details from clients.
Edge cases:

- `HttpError` thrown -> replies with `error.statusCode` and `error.toBody()`
- Fastify schema validation error (`validation` property present) -> replies with `400` and `{ error: 'invalid-request', message }`
- Fastify 4xx client parse error (such as malformed JSON or unsupported media type) -> replies with the 4xx status and `{ error: 'invalid-request', message }`
- Unexpected error -> logs full details via `request.log.error` and replies with `500` and `{ error: 'internal-error', message: 'Something went wrong on the server' }`

Errors:

- None

### gameParamsSchema, slotParamsSchema, saveParamsSchema, and deviceHeadersSchema

Signature: Exported TypeBox object schemas for `{ gameId }`, `{ gameId, slotNumber }`, `{ gameId, slotNumber, saveId }`, and the `x-device-id` header
Serves: SYS-26, SYS-28, SYS-29, SYS-30
Uses: CON-7 (`deviceHeadersSchema`, `saveIdSchema`)
Does: Validates route parameters and the device header on the routes that require one before a handler runs.
Edge cases:

- Valid game, integer slot of 1 or more, lowercase UUID save ID, and 8 to 64 character device header -> passes validation
- Missing or malformed device header on start, open, or move -> fails before any store or game work
- Slot list and delete without a device header -> allowed, because neither takes a lock
- `slotNumber < 1` or an uppercase or non-UUID save ID -> fails validation

Errors:

- Schema validation failure -> converted by `registerErrorHandler` to `400 { error: 'invalid-request', message }`

### defineServerGame

Signature: `defineServerGame<State, NewGameOptionsSchema extends TSchema, MoveSchema extends TSchema>(definition: ServerGameDefinition<State, NewGameOptionsSchema, MoveSchema>): RegisteredGame`
Serves: SYS-3, SYS-4, SYS-5, SYS-8, SYS-9, SYS-28, SYS-29, SYS-30
Uses: CON-5, CON-6, or CON-15 (game rules, including their stored value checks), CON-7 (`GameSummary`, `SummaryDetails`)
Does: Wraps one game definition so the server can validate its options and moves, create a game with a server seed, read and store its state and format version, apply a move, summarize a state, and read result details without knowing the game's types.
Edge cases:

- New game options match the game schema -> creates the state and stores it at the current format version
- Stored state is an older readable version -> upgrades it through the game's upgrade chain before checking it
- Stored state is newer than the game knows or fails the game check -> throws `HttpError(500, 'broken-save', ...)`
- Move matches the game schema and is accepted -> returns the new stored state, game over flag, summary, and versioned details
- Move matches the game schema but the rules refuse it -> returns the refusal reason without a stored state
- Stored summary details are older -> upgrades them before checking; a broken value throws `BrokenStoredValueError` so the high score route can omit that result
- Stored summary details are readable -> returns the typed details for the result boundary

Errors:

- Options fail the game schema -> throws `HttpError(400, 'invalid-options', ...)`
- Move fails the game schema -> throws `HttpError(400, 'invalid-move', ...)`
- Stored state is broken or too new -> throws `HttpError(500, 'broken-save', ...)`
- Stored summary details are broken or too new -> throws `BrokenStoredValueError` naming the problem, never an HTTP error

### numberGameServerModule, blockGameServerModule, and colourGameServerModule

Signature: `numberGameServerModule: RegisteredGame`, `blockGameServerModule: RegisteredGame`, and `colourGameServerModule: RegisteredGame`
Serves: SYS-3, SYS-4, SYS-5, SYS-8, SYS-9, SYS-17, SYS-18, SYS-19, SYS-20, SYS-21, SYS-22, SYS-29, SYS-30, SYS-41, SYS-42, SYS-43, SYS-44, SYS-45
Uses: CON-5, CON-6, or CON-15 (game rules)
Does: Registers each game's ID, categories, options schema, move schema, creation, upgrades, state check, move application, game over check, summary, and details check.
Edge cases:

- Number Game -> categories `easy`, `normal`, `hard`; options require `difficulty`; moves are `match`, `add-numbers`, `hint`, and `reshuffle`
- Block Game -> category `standard`; options are an empty object; the move is `place-shape`
- Colour Game -> categories `easy`, `normal`, and `hard`; options require `difficulty`; the move is `{ type: 'pop', index }` with a whole-number `index`, and `applyMove` returns the popped group result from the game rules
- Colour Game empty cell, isolated tile, or whole-number index outside 0 to 99 -> the rules refuse with `empty-cell`, `isolated-tile`, or `cell-out-of-range`, and the stored state stays unchanged
- Colour Game pop that leaves no move -> `isGameOver` is true, so the move route records exactly one result and frees the slot
- Colour Game malformed move, such as an unknown field or a non-whole-number index -> refused as `invalid-move` before `applyMove` runs
- Unknown option field or wrong option type -> refused as `invalid-options`

Errors:

- The wrapped game rules throw for a broken stored value or a malformed move -> reported through `defineServerGame` as the matching HTTP error

### new GameRegistry

Signature: `new GameRegistry(): GameRegistry`
Serves: CON-1, SYS-26
Uses: None
Does: Creates an empty server game registry map keyed by `gameId`.
Edge cases:

- Newly constructed registry -> contains no registered games until `register` is called

Errors:

- None

### GameRegistry.register

Signature: `register(game: RegisteredGame): void`
Serves: CON-1, SYS-26
Uses: None
Does: Adds one saved game entry to the server game registry under its unique `id`.
Edge cases:

- First registration for an `id` -> stores the game for lookup by `getSavedGame`

Errors:

- Duplicate `game.id` already registered -> throws `Error` naming the duplicate ID

### GameRegistry.getSavedGame

Signature: `getSavedGame(gameId: string): RegisteredGame`
Serves: CON-1, SYS-26, SYS-28, SYS-29, SYS-30
Uses: None
Does: Returns the registered game for `gameId` or rejects an unknown game ID with the contract 404 error.
Edge cases:

- Registered ID (`number-game`, `block-game`, or `colour-game`) -> returns the matching `RegisteredGame`

Errors:

- Unknown `gameId` -> throws `HttpError(404, 'unknown-game', ...)`

### createGameRegistry

Signature: `createGameRegistry(): GameRegistry`
Serves: CON-1, SYS-35
Uses: None
Does: Creates and returns the single unified `GameRegistry` populated with `number-game`, `block-game`, and `colour-game` and no separate room-game registry.
Edge cases:

- Called at server startup -> registers `number-game`, `block-game`, and `colour-game`

Errors:

- Duplicate registration inside startup wiring -> throws `Error`

### registerHealthRoutes

Signature: `registerHealthRoutes(app: TypedFastify): void`
Serves: CON-1, SYS-27, SYS-34, SYS-35
Uses: CON-7 (`healthResponseSchema`)
Does: Registers `GET /api/health` returning `200` with `{"status":"ok"}` validated by `healthResponseSchema`, requiring no authentication.
Edge cases:

- Unauthenticated request from any host on the local network -> returns `200 {"status":"ok"}`

Errors:

- Response shape mismatch -> caught by Fastify response serialization as an internal error and never sent malformed

### registerPlayerRoutes

Signature: `registerPlayerRoutes(app: TypedFastify, players: PlayersStore): void`
Serves: CON-1, SYS-2, SYS-26, SYS-27, SYS-35
Uses: CON-7 (`createPlayerRequestSchema`, `createPlayerResponseSchema`, `playerListResponseSchema`)
Does: Registers `GET /api/players` returning `{ playerIds }` and `POST /api/players` validating the request body against `createPlayerRequestSchema` and storing the player via `PlayersStore`, with no sign-in or password checks.
Edge cases:

- Valid new player ID (including Unicode letters and single internal spaces) -> stores and returns `201 { playerId }`
- No players exist yet -> `GET /api/players` returns `200 { playerIds: [] }`

Errors:

- Invalid or missing `playerId` or malformed JSON body -> returns `400 { error: 'invalid-request', message }`
- Player ID already taken in any letter case -> throws `HttpError(409, 'player-exists', ...)` leaving stored players unchanged

### registerSaveSlotRoutes

Signature: `registerSaveSlotRoutes(app: TypedFastify, dependencies: SaveSlotRouteDependencies): void`
Serves: CON-1, SYS-3, SYS-4, SYS-7, SYS-8, SYS-26, SYS-28, SYS-32
Uses: CON-7 (slot and save schemas), CON-5, CON-6, or CON-15 (create, read, and summarize a game)
Does: Registers the slot list, start game, open save, and delete save routes; lists every configured slot in slot order, marks an unreadable save as broken, starts a game in an empty slot, opens a save and takes its device lock with a lock-only update, and deletes the named save.
Edge cases:

- Empty slot -> listed as `save: null`
- Readable save -> listed with its save ID, player, last played time, and game summary
- Unreadable save -> listed with its save ID, player, last played time, and `broken: true`, without a summary; readable slots keep their summaries
- Save above the configured slot count -> not listed and refused as `unknown-slot` on open, move, or delete
- Start in an empty slot -> creates the game with a fresh save ID, the server seed, and this device as holder; the device header is required
- Open a readable save -> returns the state and moves only the lock after the state is read; `lastPlayedAt` stays unchanged and the device header is required
- Open a Colour Game save after a pop -> returns the fallen board, updated score and tiles left, and the same difficulty, and moves only the lock
- Open a save in an empty slot or a different save -> `save-gone` before any lock change
- Delete -> removes only the matching save even when another device holds the lock, and requires no device header
- Slot list -> requires no device header

Errors:

- Unknown game -> `404 unknown-game`
- Slot above the configured count -> `404 unknown-slot`
- Unknown player on start -> `404 unknown-player`
- Slot already used on start -> `409 slot-in-use`
- Invalid options on start -> `400 invalid-options`
- Empty slot or different save on open or delete -> `410 save-gone`
- Broken save on open -> `500 broken-save` and the lock stays where it was
- Missing device header on start or open -> `400 invalid-request`

### registerMoveRoutes

Signature: `registerMoveRoutes(app: TypedFastify, dependencies: MoveRouteDependencies): void`
Serves: CON-1, SYS-5, SYS-6, SYS-7, SYS-8, SYS-9, SYS-21, SYS-22, SYS-26, SYS-29, SYS-41, SYS-43, SYS-44, SYS-45
Uses: CON-7 (`moveRequestSchema`, `moveResponseSchema`), CON-5, CON-6, or CON-15 (apply the move)
Does: Registers `POST /api/games/:gameId/slots/:slotNumber/saves/:saveId/moves`, requires the device header, verifies the save identity before the lock, refuses a move from another device, applies the next move or answers a repeat, stores the new state and move count, and records exactly one result and frees the slot when the move ends the game. A Number Game Reshuffle and a Colour Game pop are applied through the same path.
Edge cases:

- `moveNumber` equals the save move count -> applies the move once and increments the count in the same save
- `moveNumber` is one less than the count -> answers `{ gameOver: false }` without applying anything
- Any other `moveNumber` -> `move-out-of-order`
- Save ID does not match the slot -> `save-gone` before the lock check
- Device is not the holder -> `opened-elsewhere` without changing anything
- Move ends the game -> writes the one result and deletes the save in one transaction, then answers `{ gameOver: true, result }`
- Broken stored state -> `broken-save` without changing the save
- Well-formed move refused by the rules -> `move-refused` with the rule reason and the save unchanged
- Number Game Reshuffle with one use left -> applies the move, stores the rearranged board with `reshuffleLeft: 0`, and answers `{ gameOver: false }` unless the board now has no pair and Add Numbers is also spent
- Number Game Reshuffle with no use left -> `move-refused` with reason `no-uses-left`, and the save stays unchanged
- Colour Game pop -> applies the pop, stores the fallen and closed board with its new score and tiles left, and answers `{ gameOver: false }` while the game continues
- Colour Game pop that ends the game -> stores the result with its clear bonus, records exactly one result under the difficulty, frees the slot, and answers `{ gameOver: true, result }`
- Colour Game empty cell, isolated tile, or whole-number index outside 0 to 99 -> `move-refused` with reason `empty-cell`, `isolated-tile`, or `cell-out-of-range`, and the save stays unchanged

Errors:

- Missing or malformed body -> `400 invalid-request`
- Move fails the game schema -> `400 invalid-move`
- Unknown game or slot -> `404 unknown-game` or `404 unknown-slot`
- Broken stored state -> `500 broken-save`
- Out-of-order move -> `409 move-out-of-order`
- Wrong device -> `409 opened-elsewhere`
- Stale save -> `410 save-gone`
- Rule refusal -> `422 move-refused` with `reason`

### registerHighScoreRoutes

Signature: `registerHighScoreRoutes(app: TypedFastify, dependencies: HighScoreRouteDependencies): void`
Serves: CON-1, SYS-8, SYS-9, SYS-26, SYS-30
Uses: CON-7 (`highScoresQuerySchema`, `personalBestsParamsSchema`, high score and personal best answer schemas), CON-5, CON-6, or CON-15 (read stored summary details)
Does: Registers the high score and personal best routes with a query schema for optional `category` and `limit`, checks the category and player, streams stored leaderboard results joined to their first player, upgrades and checks each result's details, catches `BrokenStoredValueError` and omits that result, stops reading once the limit holds readable results, and names one player per result. Personal bests keep reading every stored result for the player.
Edge cases:

- `limit` omitted -> defaults to 20; a value from 1 to 100 is accepted and any other value is a request error
- Unreadable details -> that result is skipped while readable results keep their order, and reading continues until the limit is reached
- Limit 1 to 100 -> at most that many readable results, after unreadable ones are removed, with no later stored rows read once the limit is filled
- No category -> every category; known category -> only that category
- Legacy result naming several players -> returned with its first stored player as `playerId`
- Personal bests -> the best readable result for the player in each category, sorted in the game's category order
- No results -> returns an empty list

Errors:

- Unknown game -> `404 unknown-game`
- Unknown category -> `400 unknown-category`
- Unknown player on personal bests -> `404 unknown-player`
- Limit below 1, above 100, or not a whole number -> `400 invalid-request`
- Broken summary details -> the result is omitted, so no route returns the retired `broken-high-score` code

### registerWebAppRoutes

Signature: `registerWebAppRoutes(app: TypedFastify, webAppDir: string): Promise<void>`
Serves: CON-1, SYS-26, SYS-31, SYS-35
Uses: CON-7 (`ApiErrorBody` contract shape)
Does: Serves static files from `webAppDir` when `index.html` exists, serves `index.html` for non-API `GET` paths so browser deep links and reloads work, and returns JSON `404 not-found` for unknown API paths, non-GET requests outside the API, or when no browser build exists.
Edge cases:

- `webAppDir/index.html` exists and a built asset (JS, CSS, audio) is requested -> serves the static asset with its content type
- `webAppDir/index.html` exists and a non-API `GET` page path is requested -> returns `200` with `index.html`
- `webAppDir/index.html` is missing -> logs a warning via `app.log.warn`, leaves API routes serving, and returns `404 { error: 'not-found', message }` for non-API `GET` requests
- Request path is `/api`, `/api?...`, or `/api/...` matching no route -> returns `404 { error: 'not-found', message }`
- Non-GET request outside `/api/` (such as `POST /games/number-game`) -> returns `404 { error: 'not-found', message }`

Errors:

- Unmatched route or missing build -> returns `404 { error: 'not-found', message }`

### buildApp

Signature: `buildApp(dependencies: AppDependencies): Promise<TypedFastify>`
Serves: CON-1, SYS-2, SYS-26, SYS-27, SYS-28, SYS-29, SYS-30, SYS-31, SYS-33, SYS-34, SYS-35
Uses: CON-7 (Fastify TypeBox type provider with API Contract schemas)
Does: Constructs the configured Fastify server with the shared error handler, player, save slot, move, high score, health, and web app delivery routes, with no authentication or account middleware.
Edge cases:

- `logRequests: false` in tests -> builds the server with request logging disabled while preserving full error and route handling
- Configured slot count -> used for every slot list and slot range check

Errors:

- Static plugin or route registration failure -> rejects the returned promise with the underlying error

### startGameServer

Signature: `startGameServer(options: StartGameServerOptions): Promise<RunningGameServer>`
Serves: CON-12, SYS-34
Uses: `readConfig` (validate the release settings), `openDatabase` (open the data folder and database), `createGameRegistry` (register both saved games), `buildApp` (construct the HTTP server)
Does: Reads the release settings, opens the database, builds the Fastify app, listens on the configured host and port, and returns a handle whose health route answers `GET /api/health` and whose `close` stops the listener and closes the database.
Edge cases:

- Container settings `HOST=0.0.0.0`, `PORT=3000`, and `DATA_DIR=/data` -> listens on the configured port and answers health
- Invalid setting -> throws `ConfigError` before the database is opened
- Data folder not writable or database migration failure -> throws the `openDatabase` error before listening
- Port already in use or another listen failure -> closes the database and rethrows
- `close` called -> stops the listener and closes the database once, leaving later calls harmless

Errors:

- Invalid or missing setting -> `ConfigError` naming the setting and its allowed range
- Unwritable data folder or failed migration -> the `openDatabase` error naming the folder or migration
- Listen failure -> the Fastify listen error after the database is closed

### createShutdownHandler

Signature: `createShutdownHandler(server: RunningGameServer, exit: (code: number) => void): (signal: string) => void`
Serves: SYS-34
Uses: `RunningGameServer` (`app.log`, `close`)
Does: Builds the one-shot signal handler that logs the signal, closes the server once, and exits with code 0 after a clean close or code 1 when closing fails, without leaving an unhandled rejection.
Edge cases:

- First signal -> logs `Received <signal>, shutting down`, closes the server, and calls `exit(0)` after the close resolves
- Close rejects -> logs the signal and the error, then calls `exit(1)`
- Second signal while the first is still closing -> ignored, so `close` and `exit` run once
- Second signal after a finished shutdown -> ignored, because the process is exiting

Errors:

- None -> a close failure is logged and becomes exit code 1 instead of a rejected promise

### GameSummary and SummaryDetails

Fields:

- `GameSummary`: `score: number`, `category: string`, and `details: SummaryDetails` - the CON-7 shape for a slot or result summary
- `SummaryDetails`: keys are field names and values are `string | number` - the CON-7 shape each game checks itself

### ServerGameDefinition, GameMoveOutcome, StartedGame, and StoredGameState

Fields:

- `ServerGameDefinition<State, NewGameOptionsSchema extends TSchema, MoveSchema extends TSchema>`: `id: string`, `categories: readonly string[]`, `newGameOptionsSchema: NewGameOptionsSchema`, `moveSchema: MoveSchema`, `createGame(options: Static<NewGameOptionsSchema>, seed: number): State`, `stateUpgrades: readonly ((stored: unknown) => unknown)[]`, `parseState(stored: unknown): State`, `applyMove(state: State, move: Static<MoveSchema>): GameMoveOutcome<State>`, `isGameOver(state: State): boolean`, `summarize(state: State): GameSummary`, `summaryDetailsUpgrades: readonly ((stored: unknown) => unknown)[]`, and `parseSummaryDetails(stored: unknown): SummaryDetails`
- `GameMoveOutcome<State>`: `{ accepted: true; state: State } | { accepted: false; reason: string }`
- `StartedGame`: `{ state: unknown; storedState: StoredGameState }`
- `StoredGameState`: `{ stateJson: string; stateVersion: number }`

### RegisteredMoveOutcome and StoredSummaryDetails

Fields:

- `RegisteredMoveOutcome`: `{ accepted: true; storedState: StoredGameState; gameOver: boolean; summary: GameSummary; storedSummaryDetails: StoredSummaryDetails } | { accepted: false; reason: string }`
- `StoredSummaryDetails`: `{ detailsJson: string; detailsVersion: number }`

### SaveSlotRouteDependencies, MoveRouteDependencies, and HighScoreRouteDependencies

Fields:

- `SaveSlotRouteDependencies`: `games: GameRegistry`, `players: PlayersStore`, `saves: SaveSlotsStore`, and `saveSlotsPerGame: number`
- `MoveRouteDependencies`: `database: DatabaseSync`, `games: GameRegistry`, `saves: SaveSlotsStore`, `highScores: HighScoresStore`, and `saveSlotsPerGame: number`
- `HighScoreRouteDependencies`: `games: GameRegistry`, `players: PlayersStore`, and `highScores: HighScoresStore`

### BrokenStoredValueError

Fields:

- `name`: `'BrokenStoredValueError'` - marks unreadable summary details without turning them into an HTTP error
- `message`: `string` - the upgrade or check problem, for the server log

### StoredSave

Fields:

- `gameId`: `string` - game identifier
- `slotNumber`: `number` - slot index from 1
- `saveId`: `string` - lowercase hyphenated UUID naming this game in the slot
- `playerId`: `string` - player whose game is saved
- `stateJson`: `string` - stored game state as JSON
- `stateVersion`: `number` - game format version of `stateJson`
- `lockedDeviceId`: `string` - device that opened the save most recently
- `lastPlayedAt`: `string` - ISO 8601 time of the last start or accepted move
- `moveCount`: `number` - number of applied moves

### SaveUpdate

Fields:

- `stateJson`: `string` - new stored state as JSON
- `stateVersion`: `number` - game format version of the new state
- `lockedDeviceId`: `string` - device that may keep saving
- `lastPlayedAt`: `string` - ISO 8601 time of the accepted move only; opening uses `lockSave` and leaves it unchanged
- `moveCount`: `number` - applied move count after the update

### StoredGameResult

Fields:

- `gameId`: `string` - game identifier
- `playerIds`: `readonly string[]` - players in stored order; a saved game writes exactly one
- `score`: `number` - final score
- `category`: `string` - category identifier
- `detailsJson`: `string` - result details as JSON
- `detailsVersion`: `number` - game format version of `detailsJson`
- `finishedAt`: `string` - ISO 8601 finish time

### RegisteredGame

Fields:

- `id`: `string` - unique game identifier matching the URL and browser registry
- `categories`: `readonly string[]` - category identifiers in display order
- `startGame`: `(options: unknown, seed: number) => StartedGame` - validates options, creates the state, and returns it with its stored form
- `readState`: `(stored: StoredGameState) => unknown` - upgrades and checks a stored state
- `applyMove`: `(stored: StoredGameState, move: unknown) => RegisteredMoveOutcome` - checks and applies one move
- `summarize`: `(stored: StoredGameState) => GameSummary` - reads a stored state for a slot summary
- `readSummaryDetails`: `(stored: StoredSummaryDetails) => SummaryDetails` - upgrades and checks result details

### ServerConfig

Fields:

- `host`: `string` - network interface address the server binds to
- `port`: `number` - TCP port number in 1 to 65535
- `dataDir`: `string` - directory holding the SQLite database file
- `saveSlotsPerGame`: `number` - configured save slot count per game in 1 to 100

### StartGameServerOptions

Fields:

- `env`: `NodeJS.ProcessEnv` - release settings read once at startup
- `webAppDir`: `string` - path to the built browser app directory
- `logRequests`: `boolean` - whether Fastify request logging is enabled

### RunningGameServer

Fields:

- `app`: `TypedFastify` - listening Fastify server
- `database`: `DatabaseSync` - open migrated SQLite database
- `config`: `ServerConfig` - validated settings the server is using
- `close`: `() => Promise<void>` - stops the listener and closes the database once

### AppDependencies

Fields:

- `database`: `DatabaseSync` - open migrated SQLite database
- `games`: `GameRegistry` - server game registry
- `saveSlotsPerGame`: `number` - configured save slot count per game
- `webAppDir`: `string` - path to the built browser app directory
- `logRequests`: `boolean` - whether Fastify request logging is enabled

### ConfigError and HttpError

Fields:

- `ConfigError`: `name 'ConfigError'` and a message naming the invalid setting and allowed range
- `HttpError`: `name 'HttpError'`, `statusCode`, `errorCode`, `message`, and optional `reason`

## OWNED DATA

### ServerConfig (runtime settings)

```ts
export interface ServerConfig {
  readonly host: string;
  readonly port: number;
  readonly dataDir: string;
  readonly saveSlotsPerGame: number;
}
```

Holds the validated runtime settings read once at server startup from `HOST`, `PORT`, `DATA_DIR`, and `SAVE_SLOTS_PER_GAME` (`SYS-32`).

### players table (canonical players)

```sql
CREATE TABLE players (
  player_id TEXT PRIMARY KEY COLLATE NOCASE,
  player_key TEXT,
  created_at TEXT NOT NULL
) STRICT;
CREATE UNIQUE INDEX players_by_player_key ON players (player_key);
```

Holds every canonical player ID as created, its Unicode case-folded `player_key` for case-insensitive uniqueness, and its ISO 8601 creation timestamp (`SYS-2`, `SYS-33`).

### save_slots table (saved games and device locks)

```sql
CREATE TABLE save_slots (
  game_id TEXT NOT NULL,
  slot_number INTEGER NOT NULL,
  save_id TEXT NOT NULL UNIQUE,
  player_id TEXT NOT NULL REFERENCES players (player_id),
  state_json TEXT NOT NULL,
  state_version INTEGER NOT NULL,
  locked_device_id TEXT NOT NULL,
  last_played_at TEXT NOT NULL,
  move_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (game_id, slot_number)
) STRICT;
```

Holds at most one game per game and slot, its unique save identifier for safe links, the game format version of its state, the device that opened it most recently, the last start or accepted move time, and the applied move count (`SYS-3`, `SYS-4`, `SYS-5`, `SYS-6`, `SYS-7`, `SYS-28`, `SYS-29`, `SYS-33`).

### high_scores and high_score_players tables (finished results)

```sql
CREATE TABLE high_scores (
  high_score_id INTEGER PRIMARY KEY,
  game_id TEXT NOT NULL,
  score INTEGER NOT NULL,
  category TEXT NOT NULL,
  details_json TEXT NOT NULL,
  details_version INTEGER NOT NULL,
  finished_at TEXT NOT NULL
) STRICT;

CREATE TABLE high_score_players (
  high_score_id INTEGER NOT NULL REFERENCES high_scores (high_score_id) ON DELETE CASCADE,
  player_id TEXT NOT NULL REFERENCES players (player_id),
  position INTEGER NOT NULL,
  PRIMARY KEY (high_score_id, position)
) STRICT;
```

Holds each finished result once with its game format version of the detail JSON and each player in stored order, so an older multi-player result remains readable while the application boundary uses its first player (`SYS-9`, `SYS-29`, `SYS-30`, `SYS-33`).

### Database schema version

```ts
export const MIGRATIONS: readonly string[];
// Stored in SQLite as PRAGMA user_version (0 .. MIGRATIONS.length)
```

Tracks the applied append-only migration version so existing databases upgrade in place without losing players, saves, or high scores and newer databases fail loudly (`SYS-33`).

### Server game registry

```ts
// Private map inside GameRegistry
Map<string, RegisteredGame>
```

Holds the single unified map of registered saved games (`number-game`, `block-game`, and `colour-game`) keyed by `gameId` (`SYS-35`).

## UNIT TESTS

- config: applies documented defaults when environment variables are unset and parses valid settings including boundary values
- config: throws `ConfigError` naming the setting and range for empty values, non-integers, out-of-range `PORT`, or out-of-range `SAVE_SLOTS_PER_GAME`
- database/open-database: creates a missing nested data folder and database file, opens an isolated in-memory database with migrations applied, and persists players across close and reopen
- database/open-database: persists saves and high scores across close and reopen
- database/open-database: throws an error naming the folder and user ID when the data folder is not writable
- database/migrations: runs migrations idempotently to the latest version and refuses a database with a newer schema version
- database/players-store: creates, lists alphabetically, and finds players case-insensitively across ASCII and Unicode letters while rejecting case-folding duplicates
- database/save-slots-store: inserts a save in an empty slot, lists saves in slot order, finds one by game and slot, updates its state, lock, move count, and last played time, and deletes only the named save
- database/save-slots-store: refuses a second save in the same slot, reports a vanished save on update or delete, and leaves a newer save untouched when an old save ID is deleted
- database/save-slots-store: `lockSave` changes only the device lock and leaves the state, state version, last played time, and move count unchanged
- database/high-scores-store: inserts one result with its player rows atomically, lists top results by score with earlier finish first, and returns a player's result only when that player is in the first stored position
- database/high-scores-store: rolls back the high score row when a player row cannot be written and refuses a result with no players
- http-error: formats `HttpError` with and without `reason`, maps validation and malformed JSON errors to `400 invalid-request`, and masks unexpected errors as `500 internal-error`
- request-schemas: rejects a missing or malformed `x-device-id` header and a non-lowercase-UUID `saveId` with `400 invalid-request`
- request-schemas: rejects a slot below 1 with `400 invalid-request`
- games/game-registry: registers and retrieves games by ID, rejects duplicate game IDs, and throws `404 unknown-game` for an unknown ID
- games/game-registry: validates new game options and moves against the game schema, upgrades and checks stored states, applies an accepted move once, reports a rule refusal without a stored state, and summarizes a state
- games/create-game-registry: registers `number-game`, `block-game`, and `colour-game` in one unified saved-game registry
- games/number-game and games/block-game: declare the expected categories, options schemas, and move schemas for both games
- games/colour-game: declares `colour-game` with categories `easy`, `normal`, and `hard`, requires a known `difficulty` option, refuses an unknown difficulty as `invalid-options`, creates a 100-tile board with score 0 and 100 tiles left, and summarizes it with exactly `tilesLeft`
- games/colour-game: declares the `pop` move schema with a whole-number `index`, applies a pop, refuses an empty cell as `empty-cell`, an isolated tile as `isolated-tile`, and an index outside 0 to 99 as `cell-out-of-range`, and reports a broken stored state as `broken-save`
- games/colour-game: refuses a move with an unknown field or a non-whole-number index as `invalid-move` before the rules run
- routes/health-routes: serves `GET /api/health` with `200 {"status":"ok"}` without authentication
- routes/player-routes: lists players, creates valid player IDs with `201`, rejects duplicates in any letter case with `409 player-exists`, and rejects invalid player IDs or malformed JSON with `400 invalid-request`
- routes/save-slot-routes: lists every configured slot as empty or readable with the right summary and slot order, and hides a stored save above the configured slot count
- routes/save-slot-routes: lists a broken save with its save ID, player, last played time, and `broken: true` while readable slots keep their summaries, and deletes the broken save without touching another slot
- routes/save-slot-routes: starts a game in an empty slot with a fresh save ID and this device as holder, refuses a used slot, unknown player, invalid options, unknown game, and slot above the configured count
- routes/save-slot-routes: opens a save and moves only the lock while leaving `lastPlayedAt` unchanged, refuses an empty slot or different save as `save-gone` before any lock change, reports a broken save without moving the lock, and deletes only the named save without a device header
- routes/save-slot-routes: refuses a missing device header on start or open as `invalid-request` and accepts a delete without one
- routes/save-slot-routes: starts a Colour Game in an empty slot for a shared player on Easy, Normal, or Hard with this device as holder and returns a 100-tile board with score 0 and 100 tiles left
- routes/save-slot-routes: lists a readable Colour Game slot with player, score, exactly `tilesLeft`, the difficulty category, and last played time, opens the same save on another device with the same board, score, tiles left, and difficulty while moving the lock, and deletes only that save
- routes/save-slot-routes: reopening a Colour Game save after a pop returns the fallen board, updated score, updated tiles left, and the same difficulty
- routes/move-routes: applies a Colour Game pop once, stores the fallen board with its new score and tiles left, and answers a game that continues with `gameOver: false`
- routes/move-routes: a Colour Game pop that ends the game records exactly one result under the difficulty with the clear bonus, frees the slot, and answers with the result
- routes/move-routes: refuses a Colour Game empty cell as `empty-cell`, an isolated tile as `isolated-tile`, and an index outside 0 to 99 as `cell-out-of-range` with the save unchanged, and refuses an unknown move field or a non-whole-number index as `invalid-move`
- routes/move-routes: applies the next move once, answers a repeat without applying it again, refuses any other move number as `move-out-of-order`, and rejects a missing or malformed body as `invalid-request`
- routes/move-routes: refuses a move from another device as `opened-elsewhere`, a stale save as `save-gone` before the lock check, a malformed game move as `invalid-move`, a rule refusal as `move-refused`, and a broken state as `broken-save`
- routes/move-routes: records exactly one result, names its one player, frees the slot, and returns the game over answer when a move ends the game
- games/number-game: declares `reshuffle` with the other Number Game moves and accepts a Reshuffle through the server adapter
- routes/move-routes: applies a Number Game Reshuffle once, stores the spent use, and refuses a later Reshuffle with `422 move-refused` and reason `no-uses-left` without changing the save
- routes/save-slot-routes: reopening a save after a Reshuffle returns the rearranged board and no Reshuffle uses left
- routes/high-score-routes: lists results best first with earlier finish first on a tie and filters by a known category
- routes/high-score-routes: omits an unreadable result before applying the limit, keeps readable results in score order, and leaves a newer result out when the limit is already filled by readable ones
- routes/high-score-routes: returns a legacy multi-player result with its first stored player as `playerId` and returns each player's best readable result per category in the game's category order
- routes/high-score-routes: uses the default limit of 20 when `limit` is omitted and rejects an unknown category as `400 unknown-category`, an unknown player as `404 unknown-player`, and an out-of-range limit as `400 invalid-request`
- games/read-stored-json: upgrades readable summary details, reports broken details with `BrokenStoredValueError`, and reports a broken state with `HttpError(500, 'broken-save')`
- routes/web-app-routes: serves built static assets and returns `index.html` for non-API `GET` paths
- routes/web-app-routes: returns JSON `404 not-found` for `/api`, unknown `/api/...` paths, non-GET requests outside `/api/`, and non-API `GET` requests when no browser build exists while logging a warning and keeping API routes working
- app: builds the Fastify instance with error handling, health, player, save slot, move, high score, and web app routes and serves requests with no authentication checks
- start-game-server: starts on the configured host and port, answers `GET /api/health`, and closes the app and database
- start-game-server: throws `ConfigError` before opening the database for an invalid setting
- start-game-server: closes the database and starts no listener when `listen` fails
- database/high-scores-store: `iterateTopResults` yields stored results in score order with earlier finish first, filters by category, names the first stored player on a legacy multi-player result, and skips a stored result with no player row
- database/high-scores-store: `iterateTopResults` reads lazily, so stopping after the first result does not read the remaining rows
- routes/high-score-routes: stops reading stored leaderboard results once `limit` readable results are collected, skipping unreadable results without reading later rows
- routes/high-score-routes: keeps the full readable personal best read for a player while the leaderboard stops at its limit
- start-game-server: `createShutdownHandler` logs the signal, closes the server once, and exits 0 after a clean close
- start-game-server: `createShutdownHandler` logs the close error and exits 1 when closing rejects, without an unhandled rejection
- start-game-server: `createShutdownHandler` ignores a second signal while the first shutdown is still running
- routes/high-score-routes: lists Colour Game results best first with earlier finish first, filters to Easy, Normal, or Hard, and rejects a category the Colour Game does not have
- routes/high-score-routes: omits a Colour Game result with an extra field, a wrong detail type, or a newer details version before the limit while readable Colour Game results keep their score order
- routes/high-score-routes: after a Colour Game ends, returns its one result in that preset's leaderboard and as Sam's personal best for that preset, sorted Easy, Normal, Hard
- routes/save-slot-routes: lists a broken Colour Game save as broken with its player and last played time while readable slots keep their summaries, and deletes only that broken save
- routes/save-slot-routes: opening a broken Colour Game save returns `500 broken-save` without moving the lock, and reopening a Colour Game save after a pop on another device keeps its board, score, tiles left, and difficulty while the later device holds the lock
- routes/move-routes: moving a broken Colour Game save returns `500 broken-save` and leaves the save unchanged
