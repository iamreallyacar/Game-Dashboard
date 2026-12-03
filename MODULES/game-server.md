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
- `http-error`: Defines `HttpError` and registers the shared JSON error handler mapping validation, parse, client, and unexpected errors to `ApiErrorBody`. Public.
- `typed-fastify`: Exports the `TypedFastify` type alias combining `FastifyInstance` with `TypeBoxTypeProvider`. Public.
- `request-schemas`: Re-exports `deviceHeadersSchema` from `@local/game-server-api` and exports `saveParamsSchema` composing `saveIdSchema` for route parameter validation. Public.
- `games/game-registry`: Registers saved games through one unified saved-game registry and looks them up by ID. Public.
- `games/create-game-registry`: Builds the server game registry containing the Number Game and Block Game. Public.
- `routes/health-routes`: Registers `GET /api/health` returning `{"status":"ok"}`. Public.
- `routes/player-routes`: Registers `GET /api/players` and `POST /api/players` with API Contract validation and duplicate detection. Public.
- `routes/web-app-routes`: Serves built browser assets and returns `index.html` for non-API `GET` requests while returning JSON `404 not-found` for unknown API paths, non-GET requests, or missing builds. Public.
- `app`: Wires Fastify with the TypeBox type provider, error handler, routes, and dependencies with no authentication or account checks. Public.
- `index`: Startup entry point that reads config, opens the database, builds the app, listens on `host:port`, and closes cleanly on shutdown signals. Private.

## PUBLIC INTERFACE

### readConfig

Signature: `readConfig(env: NodeJS.ProcessEnv): ServerConfig`
Serves: SYS-32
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
Serves: SYS-33
Uses: None
Does: Creates `dataDir` recursively if missing, verifies the running user can write to it, opens `number-game-dashboard.sqlite` inside `dataDir` with foreign keys and WAL mode enabled, and runs pending migrations.
Edge cases:

- `dataDir` does not yet exist (including nested directories) -> creates the directory and database file and brings schema to the current version
- Database already exists from a previous run -> reopens it with existing players preserved and runs only pending migrations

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

### deviceHeadersSchema and saveParamsSchema

Signature: `export { deviceHeadersSchema } from '@local/game-server-api'` and `export const saveParamsSchema: TObject<{ gameId: TString; slotNumber: TInteger; saveId: typeof saveIdSchema }>`
Serves: SYS-26
Uses: CON-7 (`deviceHeadersSchema`, `saveIdSchema`)
Does: Exposes the TypeBox Fastify route schemas that validate `x-device-id` headers (8 to 64 characters from `A-Z`, `a-z`, `0-9`, `-`) and save route parameters (`gameId`, integer `slotNumber >= 1`, lowercase UUID `saveId`).
Edge cases:

- Valid `x-device-id` header or valid `{ gameId, slotNumber, saveId }` route parameters -> passes Fastify validation
- Missing or malformed `x-device-id`, `slotNumber < 1`, or uppercase/non-UUID `saveId` -> fails Fastify validation before route handler execution

Errors:

- Schema validation failure -> converted by `registerErrorHandler` to `400 { error: 'invalid-request', message }`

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
Serves: CON-1, SYS-26
Uses: None
Does: Returns the registered game for `gameId` or rejects an unknown game ID with the contract 404 error.
Edge cases:

- Registered ID (`number-game` or `block-game`) -> returns the matching `RegisteredGame`

Errors:

- Unknown `gameId` -> throws `HttpError(404, 'unknown-game', ...)`

### createGameRegistry

Signature: `createGameRegistry(): GameRegistry`
Serves: CON-1, SYS-35
Uses: None
Does: Creates and returns the single unified `GameRegistry` populated with both `number-game` and `block-game` and no separate room-game registry.
Edge cases:

- Called at server startup -> registers `number-game` and `block-game`

Errors:

- Duplicate registration inside startup wiring -> throws `Error`

### registerHealthRoutes

Signature: `registerHealthRoutes(app: TypedFastify): void`
Serves: CON-1, SYS-27, SYS-35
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
Serves: CON-1, SYS-2, SYS-26, SYS-27, SYS-31, SYS-35
Uses: CON-7 (Fastify TypeBox type provider with API Contract schemas)
Does: Constructs the configured Fastify server with the shared error handler, health routes, player routes, and web app delivery routes, with no authentication or account middleware.
Edge cases:

- `logRequests: false` in tests -> builds the server with request logging disabled while preserving full error and route handling

Errors:

- Static plugin or route registration failure -> rejects the returned promise with the underlying error

### TypedFastify

```ts
export type TypedFastify = FastifyInstance<
  RawServerDefault,
  RawRequestDefaultExpression,
  RawReplyDefaultExpression,
  FastifyBaseLogger,
  TypeBoxTypeProvider
>;
```

Fields:

- `FastifyInstance` parameterized with Node HTTP defaults, `FastifyBaseLogger`, and `TypeBoxTypeProvider` so route schemas type request and response handlers directly

### SaveParams

Fields:

- `gameId`: `string` - game identifier route segment
- `slotNumber`: `number` - whole number slot index (`>= 1`)
- `saveId`: `string` - lowercase hyphenated UUID validated by `saveIdSchema`

### ServerConfig

Fields:

- `host`: `string` - network interface address the server binds to
- `port`: `number` - TCP port number in 1 to 65535
- `dataDir`: `string` - directory holding the SQLite database file
- `saveSlotsPerGame`: `number` - configured save slot count per game in 1 to 100

### ConfigError

Fields:

- `name`: `'ConfigError'` - error class name distinguishing startup configuration errors
- `message`: `string` - explanation naming the invalid setting and allowed range

### HttpError

Fields:

- `name`: `'HttpError'` - error class name for expected HTTP errors
- `statusCode`: `number` - HTTP status code
- `errorCode`: `string` - machine-readable error code from `SYS-26`
- `message`: `string` - human-readable explanation
- `reason`: `string | undefined` - optional rule-refusal reason

### RegisteredGame

Fields:

- `id`: `string` - unique game identifier matching the URL and browser game registry (`number-game`, `block-game`); `categories` and save, move, and summary methods are added in M2 when `CON-5` and `CON-6` connect

### AppDependencies

Fields:

- `database`: `DatabaseSync` - open migrated SQLite database
- `games`: `GameRegistry` - server game registry
- `saveSlotsPerGame`: `number` - configured save slot count per game
- `webAppDir`: `string` - path to the built browser app directory
- `logRequests`: `boolean` - whether Fastify request logging is enabled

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

### Database schema version

```ts
export const MIGRATIONS: readonly string[];
// Stored in SQLite as PRAGMA user_version (0 .. MIGRATIONS.length)
```

Tracks the applied append-only migration version so existing databases upgrade in place without losing records and newer databases fail loudly (`SYS-33`).

### Server game registry

```ts
// Private map inside GameRegistry
Map<string, RegisteredGame>
```

Holds the single unified map of registered saved games (`number-game` and `block-game`) keyed by `gameId` (`SYS-35`).

Schemas for saves, high scores, device locks, save identifiers, move counts, and last played times are deferred to M2 (their existing SQLite tables remain intact in the append-only migration history).

## UNIT TESTS

- config: applies documented defaults when environment variables are unset and parses valid settings including boundary values
- config: throws `ConfigError` naming the setting and range for empty values, non-integers, out-of-range `PORT`, or out-of-range `SAVE_SLOTS_PER_GAME`
- database/open-database: creates a missing nested data folder and database file, opens an isolated in-memory database with migrations applied, and persists players across close and reopen
- database/open-database: throws an error naming the folder and user ID when the data folder is not writable
- database/migrations: runs migrations idempotently to the latest version and refuses a database with a newer schema version
- database/players-store: creates, lists alphabetically, and finds players case-insensitively across ASCII and Unicode letters while rejecting case-folding duplicates
- http-error: formats `HttpError` with and without `reason`, maps validation and malformed JSON errors to `400 invalid-request`, and masks unexpected errors as `500 internal-error`
- request-schemas: rejects a missing or malformed `x-device-id` header and a non-lowercase-UUID `saveId` with `400 invalid-request`
- games/game-registry: registers and retrieves games by ID, rejects duplicate game IDs, and throws `404 unknown-game` for an unknown ID
- games/create-game-registry: registers both `number-game` and `block-game` in one unified saved-game registry
- routes/health-routes: serves `GET /api/health` with `200 {"status":"ok"}` without authentication
- routes/player-routes: lists players, creates valid player IDs with `201`, rejects duplicates in any letter case with `409 player-exists`, and rejects invalid player IDs or malformed JSON with `400 invalid-request`
- routes/web-app-routes: serves built static assets and returns `index.html` for non-API `GET` paths
- routes/web-app-routes: returns JSON `404 not-found` for `/api`, unknown `/api/...` paths, non-GET requests outside `/api/`, and non-API `GET` requests when no browser build exists while logging a warning and keeping API routes working
- app: builds the Fastify instance with error handling, health, player, and web app routes and serves requests with no authentication checks
