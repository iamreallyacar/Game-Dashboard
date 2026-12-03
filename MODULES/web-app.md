# Web App

Component: Web App in `ARCHITECTURE.md`

## MODULES

- `routing/routes`: Parses browser URL paths into typed routes (dashboard, game page, compatibility routes, and not-found) and builds canonical URLs. Public.
- `routing/router`: Pushes browser history entries, intercepts same-origin link clicks, and notifies subscribers on navigation and `popstate` events. Public.
- `api/device-id`: Reads or generates a random device identity in `localStorage` that satisfies `deviceIdSchema`. Public.
- `api/api-request`: Sends same-origin JSON HTTP requests, validates outgoing requests, headers, incoming answers, and error bodies via the API Contract, and maps network or API failures to typed errors. Public.
- `api/game-server-api`: Provides typed HTTP client calls for player listing and creation. Public.
- `games/browser-game`: Defines the unified `BrowserGame` registration interface shared across the dashboard and game pages. Public.
- `games/browser-game-registry`: Stores registered browser games in order, finds them by ID, and rejects duplicate IDs. Public.
- `games/create-browser-game-registry`: Builds the browser game registry containing both the Number Game and the Block Game. Public.
- `games/number-game/number-game-module`: Exports the Number Game registration metadata (`id`, `name`, and `description`). Private.
- `games/block-game/block-game-module`: Exports the Block Game registration metadata (`id`, `name`, and `description`). Private.
- `App.svelte`: Renders the site header with the dashboard title link, resolves the active page from the router and registry, and wraps page rendering in an error boundary. Public.
- `pages/DashboardPage.svelte`: Renders the list of registered games with each game's name, description, and link to its game page. Public.
- `pages/GamePage.svelte`: Renders a game's heading, description, and the password-free player picker entry point for M1 (save slots and leaderboards are added in M2). Public.
- `pages/NotFoundPage.svelte`: Renders the not-found message with a link back to the dashboard. Public.
- `components/PlayerPicker.svelte`: Lists existing player IDs for password-free selection and creates new player IDs while reporting contract or duplicate errors. Public.
- `main`: Mounts `App.svelte` into `#app` and loads the mobile-first stylesheet (`app.css`). Private.

## PUBLIC INTERFACE

### parseRoute

Signature: `parseRoute(path: string): Route`
Serves: SYS-1, SYS-25
Uses: None
Does: Maps a browser URL pathname to a `Route` for the dashboard, a game page (including `/new`, `/load`, and `/high-scores` compatibility paths), or the not-found page.
Edge cases:

- `/` -> returns `{ page: 'dashboard' }`
- `/games/:gameId`, `/games/:gameId/new`, `/games/:gameId/load`, or `/games/:gameId/high-scores` (with optional trailing slash) -> returns `{ page: 'game', gameId }`
- Unknown path or invalid percent-encoding -> returns `{ page: 'not-found' }`

Errors:

- None -> malformed or unknown paths always return `{ page: 'not-found' }` and never throw

### routePath

Signature: `routePath(route: PageRoute): string`
Serves: SYS-1, SYS-25
Uses: None
Does: Builds the canonical URL pathname for a `PageRoute` so `parseRoute(routePath(route))` round-trips to the same route.
Edge cases:

- `{ page: 'dashboard' }` -> returns `'/'`
- `{ page: 'game', gameId }` with characters needing URL encoding -> encodes `gameId` with `encodeURIComponent`

Errors:

- None

### navigate

Signature: `navigate(path: string): void`
Serves: SYS-1, SYS-25
Uses: None
Does: Updates `window.history` when `path` differs from `window.location.pathname`, scrolls to the top of the viewport, and notifies active route listeners.
Edge cases:

- `path` equals `window.location.pathname` -> does not push a duplicate history entry, still scrolls to top and notifies listeners

Errors:

- None

### startRouter

Signature: `startRouter(listener: (path: string) => void): () => void`
Serves: SYS-1, SYS-25
Uses: None
Does: Registers `listener` for `popstate` events and plain left-clicks on same-origin `<a>` links without `target` or `download` attributes, returning an unsubscribe function that removes global listeners when the last subscriber stops.
Edge cases:

- Click with modifier key (`metaKey`, `ctrlKey`, `shiftKey`, `altKey`), non-left button, `target="_blank"`, `download`, or external origin -> ignores the click so the browser handles it natively
- Returned stop function called -> unsubscribes `listener` and removes `popstate` and `click` listeners when no subscribers remain

Errors:

- None

### getDeviceId

Signature: `getDeviceId(storage?: Storage): string`
Serves: SYS-26
Uses: CON-4 (`checkContractValue` with `deviceIdSchema`)
Does: Returns the persisted device identity from `storage` (defaulting to `window.localStorage`), or generates, stores, and returns a new 32-character lowercase hexadecimal ID using `crypto.getRandomValues`.
Edge cases:

- Stored value already matches the 32-hex format and `deviceIdSchema` -> returns the existing ID unchanged
- Stored value is missing or fails validation -> generates and persists a new valid 32-hex ID

Errors:

- Storage unavailable or quota error -> propagates the storage error without swallowing it

### requestJson

Signature: `requestJson<ResponseSchema extends TSchema>(request: ApiRequest, responseSchema: ResponseSchema): Promise<Static<ResponseSchema>>`
Serves: SYS-2, SYS-26
Uses: CON-1 (same-origin HTTP fetch), CON-4 (`checkContractValue`, `apiErrorBodySchema`, `deviceIdSchema`)
Does: Validates `request.deviceId` against `deviceIdSchema` and `request.body` against `request.requestSchema` when supplied, sends the same-origin JSON HTTP request, and validates the JSON response against `responseSchema`.
Edge cases:

- `request.body` omitted -> sends no `content-type` header and no body
- `request.deviceId` provided -> sends `x-device-id` header after passing `deviceIdSchema`

Errors:

- `request.deviceId` or `request.body` fails its contract schema -> rejects with `Error` naming the contract mismatch without sending an HTTP request
- Network failure -> rejects with `NetworkError`
- Non-2xx response with a valid `ApiErrorBody` -> rejects with `ApiError(status, error, message, reason ?? null)`
- Non-2xx response without a valid `ApiErrorBody` -> rejects with `ApiError(status, 'unexpected-error', ..., null)`
- 2xx response is not JSON or fails `responseSchema` -> rejects with `Error` describing the contract mismatch

### describeError

Signature: `describeError(error: unknown): string`
Serves: SYS-26
Uses: None
Does: Extracts a user-displayable message string from an `Error` instance or falls back to `String(error)`.
Edge cases:

- Non-Error thrown value -> returns `String(error)`

Errors:

- None

### listPlayerIds

Signature: `listPlayerIds(): Promise<readonly string[]>`
Serves: SYS-2, SYS-26
Uses: CON-1 (`GET /api/players`), CON-4 (`playerListResponseSchema`)
Does: Fetches the shared list of stored player IDs from the server and validates the answer against `playerListResponseSchema`.
Edge cases:

- Server has no players -> resolves to `[]`

Errors:

- Network failure, API error, or invalid response shape -> rejects with `NetworkError`, `ApiError`, or contract `Error`

### createPlayer

Signature: `createPlayer(playerId: string): Promise<string>`
Serves: SYS-2, SYS-26
Uses: CON-1 (`POST /api/players`), CON-4 (`createPlayerRequestSchema`, `createPlayerResponseSchema`)
Does: Validates `{ playerId }` against `createPlayerRequestSchema` before sending `POST /api/players`, validates the response against `createPlayerResponseSchema`, and returns the stored `playerId`.
Edge cases:

- Valid new name (including Unicode characters and single spaces between words) -> sends the request and returns the created `playerId`

Errors:

- `playerId` fails `createPlayerRequestSchema` (empty, leading/trailing space, double space, over 24 characters, disallowed symbol) -> rejects locally with `Error` without calling `fetch`
- Duplicate player ID in any letter case -> rejects with `ApiError(409, 'player-exists', ...)`
- Network failure or malformed server answer -> rejects with `NetworkError` or contract `Error`

### new BrowserGameRegistry

Signature: `new BrowserGameRegistry<Game extends { readonly id: string }>(): BrowserGameRegistry<Game>`
Serves: SYS-1, SYS-25
Uses: None
Does: Creates an empty browser game registry map preserving insertion order.
Edge cases:

- Newly constructed registry -> `listGames()` returns `[]` and `findGame` returns `null`

Errors:

- None

### BrowserGameRegistry.register

Signature: `register(game: Game): void`
Serves: SYS-1, SYS-25
Uses: None
Does: Registers a browser game entry under its unique `id` while preserving registration order.
Edge cases:

- Multiple distinct games registered -> stored in registration order

Errors:

- Duplicate `game.id` -> throws `Error` naming the duplicate ID

### BrowserGameRegistry.findGame

Signature: `findGame(gameId: string): Game | null`
Serves: SYS-1, SYS-25
Uses: None
Does: Returns the registered browser game matching `gameId`, or `null` when no game has that ID.
Edge cases:

- Unknown `gameId` -> returns `null` so `App.svelte` renders `NotFoundPage`

Errors:

- None

### BrowserGameRegistry.listGames

Signature: `listGames(): readonly Game[]`
Serves: SYS-1
Uses: None
Does: Returns every registered browser game in registration order for the dashboard listing.
Edge cases:

- Empty registry -> returns `[]`

Errors:

- None

### createBrowserGameRegistry

Signature: `createBrowserGameRegistry(): BrowserGameRegistry<BrowserGame>`
Serves: SYS-1, SYS-25
Uses: None
Does: Creates the unified browser game registry populated with the Number Game and the Block Game.
Edge cases:

- Called on app startup -> registers `number-game` first and `block-game` second

Errors:

- Duplicate ID during startup registration -> throws `Error`

### App

Signature: `Component<Record<string, never>>` (Svelte component `App.svelte`)
Serves: SYS-1, SYS-25, SYS-36
Uses: CON-1 (through child pages)
Does: Renders the persistent site header containing the `Game Dashboard` link to `/`, resolves the current path via `startRouter`, `parseRoute`, and `createBrowserGameRegistry`, and mounts `DashboardPage`, `GamePage`, or `NotFoundPage` with no sign-in UI.
Edge cases:

- Unknown URL path or unknown `gameId` -> renders `NotFoundPage` while keeping the header link back to `/`
- Runtime render error in a child page -> caught by `<svelte:boundary>` and shows `Something went wrong` with `Try again` and `Dashboard` links

Errors:

- Child render error -> displayed in `role="alert"` via `describeError`

### DashboardPage

Signature: `Component<{ readonly games: readonly BrowserGame[] }>` (Svelte component `DashboardPage.svelte`)
Serves: SYS-1, SYS-25, SYS-36
Uses: None
Does: Renders every registered game as an accessible link card showing its name and short description in a responsive mobile-first grid without sideways scrolling.
Edge cases:

- Phone portrait (360 by 640) and laptop (1280 by 800) viewports -> cards wrap within viewport width with no horizontal overflow

Errors:

- None

### GamePage

Signature: `Component<{ readonly game: BrowserGame }>` (Svelte component `GamePage.svelte`)
Serves: SYS-1, SYS-2, SYS-25, SYS-36
Uses: CON-1 (through `PlayerPicker`)
Does: Renders the selected game's heading, description, and the `PlayerPicker` section directly on both game pages for M1 so players can create or select an identity without passwords (save slots and leaderboards are added in M2).
Edge cases:

- Opened via `/games/number-game`, `/games/block-game`, or compatibility paths `/new`, `/load`, `/high-scores` -> shows the matching game title, description, and `PlayerPicker`
- Player picked or created via `PlayerPicker` -> displays the selected player ID on the page

Errors:

- Player list load or create failure -> surfaced inline inside `PlayerPicker` in `role="alert"` without crashing the page

### NotFoundPage

Signature: `Component<Record<string, never>>` (Svelte component `NotFoundPage.svelte`)
Serves: SYS-1, SYS-25
Uses: None
Does: Renders the `Page not found` heading and a link back to `/`.
Edge cases:

- Shown for any unknown path or unknown game ID -> provides a working navigation link back to the dashboard

Errors:

- None

### PlayerPicker

Signature: `Component<{ readonly onPick: (playerId: string) => void }>` (Svelte component `PlayerPicker.svelte`)
Serves: SYS-2, SYS-26, SYS-36
Uses: CON-1 (`listPlayerIds`, `createPlayer`), CON-4 (`createPlayerRequestSchema`, `createPlayerResponseSchema`, `playerListResponseSchema`)
Does: Loads and displays existing player IDs as selectable buttons with no password field, and submits a typed new player ID without silently trimming whitespace so leading or trailing spaces are refused.
Edge cases:

- No existing players -> shows an empty-list message and the create form
- Existing player button clicked -> calls `onPick(playerId)` immediately without a password
- Valid new name submitted -> creates via `createPlayer` and calls `onPick(createdPlayerId)`

Errors:

- Invalid player ID (empty, leading/trailing space, double space, over 24 characters) or `409 player-exists` -> displays the error in `role="alert"` and keeps the player list unchanged
- Player list fetch fails -> displays the error in `role="alert"` with a `Try again` button

### Route and PageRoute

Fields:

- `Route`: `{ readonly page: 'dashboard' } | { readonly page: 'game'; readonly gameId: string } | { readonly page: 'not-found' }` (play and outdated-play-link variants are added in M2)
- `PageRoute`: `{ readonly page: 'dashboard' } | { readonly page: 'game'; readonly gameId: string }`

### ApiRequest

Fields:

- `method`: `'GET' | 'POST'` - HTTP method (`DELETE` is added in M2)
- `path`: `string` - same-origin request path
- `body`: `unknown` - optional JSON request body
- `requestSchema`: `TSchema | undefined` - optional API Contract schema checked before sending `body`
- `deviceId`: `string | undefined` - optional `x-device-id` header value checked against `deviceIdSchema`

### ApiError

Fields:

- `name`: `'ApiError'` - error class name
- `status`: `number` - HTTP status code
- `errorCode`: `string` - machine-readable error code or `'unexpected-error'`
- `message`: `string` - human-readable message from the server or status fallback
- `reason`: `string | null` - optional refusal reason or `null`

### NetworkError

Fields:

- `name`: `'NetworkError'` - error class name for unreachable server or transport failures
- `message`: `string` - readable connection error message

### BrowserGame

Fields:

- `id`: `string` - unique game ID matching the server registry (`number-game`, `block-game`)
- `name`: `string` - display title shown on the dashboard and game page
- `description`: `string` - short description shown on the dashboard and game page (high score category display labels and lazy play/options loaders are added in M2)

## OWNED DATA

### Device identity

```ts
// localStorage key: 'game-dashboard.device-id'
// Value: 32 lowercase hexadecimal characters (/^[0-9a-f]{32}$/), matching deviceIdSchema
```

Holds the browser's persistent random device identity sent in `x-device-id` headers (`SYS-26`).

### Page and selection state

```ts
interface AppNavigationState {
  path: string;
  route: Route;
  game: BrowserGame | null;
}

interface GamePageState {
  selectedPlayerId: string | null;
}

interface PlayerPickerState {
  playersRequest: Promise<readonly string[]>;
  newPlayerId: string;
  createError: string | null;
  isCreating: boolean;
}
```

Holds the active URL route resolved by `App.svelte`, the selected player on `GamePage.svelte`, and the form/loading/error state inside `PlayerPicker.svelte` (`SYS-1`, `SYS-2`, `SYS-25`).

### Browser game registry

```ts
// BrowserGameRegistry<BrowserGame>
Map<string, BrowserGame>
```

Holds the registered browser games (`number-game` and `block-game`) with their display names and descriptions (`SYS-1`, `SYS-25`).

Schemas for the browser working copy of an open game, pending move queue, high score category display labels, and device-local mute choice are deferred to M2 through M5.

## UNIT TESTS

- routing/routes: parses `/`, `/games/:gameId`, and compatibility paths `/new`, `/load`, and `/high-scores`, and round-trips `routePath`
- routing/routes: maps unknown paths and broken percent-encoding to `not-found`
- routing/router: intercepts plain same-origin link clicks, ignores modified or external links, responds to `popstate`, updates history via `navigate`, and cleans up global listeners on stop
- api/device-id: generates and persists a valid 32-hex device ID matching `deviceIdSchema` and replaces an invalid stored ID
- api/device-id: propagates storage errors without swallowing them when reading or writing fails
- api/api-request: sends JSON bodies and validated `x-device-id` headers, validates responses, formats errors via `describeError`, and rejects invalid outgoing request bodies or device IDs before calling `fetch`
- api/api-request: maps error JSON bodies to `ApiError` (with optional `reason`), non-JSON error responses to `unexpected-error`, malformed success bodies to a contract error, and fetch failures to `NetworkError`
- api/game-server-api: lists player IDs, creates valid player IDs, rejects invalid player IDs locally before `fetch`, and propagates `409 player-exists` as `ApiError`
- games/browser-game-registry: lists registered games in order, finds games by ID, returns `null` for unknown IDs, and throws on duplicate IDs
- games/create-browser-game-registry: registers both `number-game` and `block-game` with their names and descriptions
- App.svelte: renders the persistent `Game Dashboard` header link, routes between dashboard, game pages (including compatibility URLs), and not-found page for unknown paths or game IDs, with no sign-in UI
- App.svelte: catches a child render error in the error boundary, shows the error in `role="alert"` via `describeError`, and offers `Try again` and `Dashboard` links
- pages/DashboardPage.svelte: renders both registered games with their names, descriptions, and links to `/games/number-game` and `/games/block-game`
- pages/GamePage.svelte: renders the game title, description, and `PlayerPicker` entry point, shows the picked player ID, and surfaces player list errors without crashing
- pages/NotFoundPage.svelte: renders the not-found heading and a link back to `/`
- components/PlayerPicker.svelte: lists existing players for selection without passwords, creates a valid new player, and refuses empty, leading-space, double-space, over-24-character, or duplicate names while keeping the player list unchanged
- components/PlayerPicker.svelte: shows the empty-list message when no players exist and shows an error alert with a working `Try again` button when loading players fails
