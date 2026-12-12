# Web App

Component: Web App in `ARCHITECTURE.md`

## MODULES

- `routing/routes`: Parses browser URL paths into typed routes (dashboard, game page, play page, outdated play link, and not-found) and builds canonical URLs. Public.
- `routing/router`: Pushes browser history entries, intercepts same-origin link clicks, and notifies subscribers on navigation and `popstate` events. Public.
- `api/device-id`: Reads or generates a random device identity in `localStorage` that satisfies `deviceIdSchema`. Public.
- `api/api-request`: Sends same-origin JSON HTTP requests, validates outgoing requests, headers, incoming answers, and error bodies via the API Contract, and maps network or API failures to typed errors. Public.
- `api/game-server-api`: Provides typed HTTP client calls for players, save slots, saves, moves, high scores, and personal bests. Public.
- `saving/move-sync`: Sends one open game's moves to the server in order, retries failures on the documented schedule, and reports save status. Public.
- `games/browser-game`: Defines the unified `BrowserGame` registration interface shared across the dashboard and game pages, including category labels, detail formatting, and lazy loaders. Public.
- `games/browser-game-registry`: Stores registered browser games in order, finds them by ID, and rejects duplicate IDs. Public.
- `games/create-browser-game-registry`: Builds the browser game registry containing the Number Game, Block Game, and Colour Game. Public.
- `games/number-game/number-game-module`: Exports the Number Game registration metadata, difficulty category labels, detail formatter, and lazy loaders. Private.
- `games/number-game/describe-number-game-details`: Formats a Number Game summary's stage and difficulty for a slot or result. Private.
- `games/number-game/NumberGameOptionsForm.svelte`: Collects the difficulty for a new Number Game and submits it to the new-game setup. Public.
- `games/number-game/NumberGamePlayScreen.svelte`: Runs one Number Game board, applies matches, Add Numbers, Reshuffle, and hints, sends every accepted move to the save queue, and shows feedback, sound, the remaining-action message, and the game over panel. Public.
- `games/number-game/NumberGameBoard.svelte`: Draws the numbered and empty cells, marks selected, hinted, and refused cells, and places the match effects over the board. Private.
- `games/number-game/NumberGameActionBar.svelte`: Shows Add Numbers, Reshuffle, and Hint with their remaining uses and the reset note under each control. Private.
- `games/number-game/NumberGameMatchEffect.svelte`: Shows the points, cheer words, burst, and reduced-motion static highlight over a cleared pair. Private.
- `games/number-game/tap-cell.ts`: Turns a cell tap into a selection, deselection, match, or refusal. Private.
- `games/number-game/match-effect.ts`: Defines one cleared-pair effect and its board positions. Private.
- `games/number-game/match-refusal-messages.ts`: Holds the readable message for each Number Game match refusal. Private.
- `games/number-game/remaining-action-suggestion.ts`: Names Add Numbers, Reshuffle, or both when no pair has line of sight. Private.
- `games/number-game/difficulty-labels.ts`: Holds the display label for each difficulty. Private.
- `games/number-game/number-game-sounds.ts`: Maps each Number Game event, including Reshuffle, to its sound and lists every sound to preload. Private.
- `games/reduced-motion-preference.svelte.ts`: Reads the device reduced-motion preference and reports changes. Private.
- `games/timed-state.svelte.ts`: Shows a value or a list of effects for a fixed time and clears them on dispose. Private.
- `games/board-position.ts`: Defines a zero-based board row and column used to place effects. Private.
- `components/PointsPopUp.svelte`: Shows the floating points, an optional clear bonus, and cheer words over a board cell. Private.
- `components/GameOverPanel.svelte`: Shows why a game ended, the final result, and the new-game and dashboard choices. Private.
- `components/StatusBar.svelte`: Shows the labelled values a game keeps on screen, such as score, stage, and difficulty. Private.
- `components/pop-up-timing.ts`: Holds the time a points pop-up stays on screen. Private.
- `components/board-grid-line.ts`: Holds the line width shared by the board grid and its effects. Private.
- `audio/sound-player.ts`: Defines tone, clip, one-of, and layered sounds and plays them through one shared player, returning any spoken cheer words. Public.
- `audio/clip-sounds.ts`: Builds the shared game-over, cheer, and wrong-match clip pools. Private.
- `audio/clip-credits.ts`: Checks a sound credits document against the recorded clip files and reports every missing or incomplete credit. Public.
- `audio/bell-tones.ts`: Builds a bell-like tone from a main note and a quiet overtone. Private.
- `games/block-game/block-game-module`: Exports the Block Game registration metadata, standard category label, detail formatter, and lazy loaders. Private.
- `games/block-game/describe-block-game-details`: Formats a Block Game summary's lines cleared for a slot or result. Private.
- `games/block-game/BlockGameOptionsForm.svelte`: Submits the empty Block Game options to the new-game setup. Public.
- `games/block-game/BlockGamePlayScreen.svelte`: Runs one Block Game board, places shapes by drag or by two selections, sends every accepted placement to the save queue, and shows previews, feedback, sound, reduced motion, and the game over panel. Public.
- `games/block-game/BlockGameBoard.svelte`: Draws the fixed board, turns cells into row-and-column destination buttons while a slot is selected, and shows placement previews and clear effects. Private.
- `games/block-game/BlockGameSlots.svelte`: Draws the three shape slots as buttons, marks the selected and returned slot, and starts a drag or a selection. Private.
- `games/block-game/BlockGameShape.svelte`: Draws one fixed shape at a requested cell size. Private.
- `games/block-game/BlockGameClearEffect.svelte`: Shows cleared cells and points after a line clear, with a static highlight under reduced motion. Private.
- `games/block-game/block-game-selection`: Chooses a shape slot, builds a destination-cell preview and move, and describes a destination for assistive technology. Private.
- `games/block-game/tap-wobble`: Measures a slot press against the small distance a tap may wobble before it becomes a drag. Private.
- `games/block-game/block-colours`: Holds the display colour for each block colour index. Private.
- `games/block-game/block-game-sounds`: Maps each Block Game event to its sound and lists every sound to preload. Private.
- `games/block-game/clear-effect`: Defines one line-clear effect and its board positions. Private.
- `games/block-game/describe-shape`: Describes a shape's block count and size for an accessible name. Private.
- `games/block-game/drop-target`: Turns pointer positions and board measurements into a snapped drop target and a grabbed-shape offset. Private.
- `games/block-game/placement-preview`: Builds the landing and line-clear preview for one drop or destination. Private.
- `games/block-game/placement-refusal-messages`: Holds the readable message for each Block Game placement refusal. Private.
- `games/colour-game/colour-game-module`: Exports the Colour Game registration metadata, difficulty category labels, detail formatter, and lazy loaders. Private.
- `games/colour-game/describe-colour-game-details`: Formats a Colour Game summary's tiles left or `board cleared` and its difficulty for a slot or result. Private.
- `games/colour-game/colour-difficulty-labels`: Holds the display label for each Colour Game difficulty. Private.
- `games/colour-game/ColourGameOptionsForm.svelte`: Collects the difficulty for a new Colour Game and submits it to the new-game setup. Public.
- `games/colour-game/ColourGamePlayScreen.svelte`: Runs one Colour Game board, selects and pops side-connected groups, sends every pop to the save queue, and shows previews, falling tiles, points, clear bonus, cheer words, sound, reduced motion, and the game over panel. Public.
- `games/colour-game/ColourGameBoard.svelte`: Draws the fixed 10 by 10 tile board with grid lines, symbols, colour-name tooltips, row-and-column accessible names, the selected group, the refused tile, and the pop effects with their points, clear bonus, and cheer words. Private.
- `games/colour-game/ColourGameLegend.svelte`: Lists each colour in play with its symbol and colour name. Private.
- `games/colour-game/colour-game-selection`: Turns a tile selection into a group highlight, a pop move, a cleared preview, or a refusal. Private.
- `games/colour-game/colour-game-sounds`: Maps each Colour Game event, including a big pop, a game-ending clear bonus, and game over, to its sound and lists every sound to preload. Private.
- `games/colour-game/pop-effect`: Defines one popped-group effect and its board positions. Private.
- `App.svelte`: Renders the site header with the dashboard title link and the mute control, resolves the active page from the router and registry, and wraps page rendering in an error boundary. Public.
- `pages/DashboardPage.svelte`: Renders the list of registered games with each game's name, description, and link to its game page. Public.
- `pages/GamePage.svelte`: Combines the game heading, leaderboard, save slots, and new-game setup, and navigates to the play page when a save starts or continues. Public.
- `pages/PlayPage.svelte`: Opens one saved game, loads its play screen, sends every accepted move through `MoveSync`, and shows save status, game over, and load errors. Public.
- `pages/OutdatedPlayLinkPage.svelte`: Explains that a slot-only play link cannot open a game and offers the save slots and dashboard. Public.
- `pages/NotFoundPage.svelte`: Renders the not-found message with a link back to the dashboard. Public.
- `components/PlayerPicker.svelte`: Lists existing player IDs for password-free selection and creates new player IDs while reporting contract or duplicate errors. Public.
- `components/SaveSlotList.svelte`: Loads and lists every slot with its summary or broken marker, starts a new game from an empty slot, continues a readable save, and deletes a named save. Public.
- `components/NewGameSetup.svelte`: Collects a player and the game's options for one empty slot, starts the game, and reports a refusal without replacing another save. Public.
- `components/GameLeaderboard.svelte`: Shows the game's top results, an optional category filter, and a player's personal bests. Public.
- `components/TopResultsTable.svelte`: Loads and renders ranked high scores for the selected category with one player per row. Public.
- `components/PersonalBestsList.svelte`: Loads and renders one player's best readable result in each category. Public.
- `components/format-game-result.ts`: Formats result details and finish dates for the leaderboard and personal bests. Private.
- `components/SaveStatusBanner.svelte`: Shows the retry, opened-elsewhere, save-gone, and out-of-sync save notices with their actions. Public.
- `components/SaveGoneNotice.svelte`: Shows the save slots and dashboard links without a reload control when a save no longer exists. Public.
- `components/SoundToggle.svelte`: Shows the header mute control with its current state and action, exposes its pressed state, and toggles the shared player's device-local mute choice. Public.
- `start-browser-app`: Mounts `App.svelte` into `#app`, loads the mobile-first stylesheet (`app.css`), and is the browser entry bundled into the release build. Public.
- `main`: Calls `start-browser-app` as the page entry module. Private.

`components/SoundToggle.svelte`, `audio/sound-player.ts`, `NumberGamePlayScreen.svelte`, and `BlockGamePlayScreen.svelte` already exist. M5 changes only the mute control's visible text, accessible name, and pressed state; the player and both play screens keep their behavior and gain the missing tests listed below. `audio/clip-credits.ts` is new. Every other module in this list already exists and is unchanged by M5.

`start-browser-app` is new and takes over the mount work that `main` already performs today; `main` changes only to call it. M6 adds the release build contract and the verification listed below. Every other module already exists and is unchanged by M6.

M7 changes `BlockGameSlots.svelte`, `BlockGamePlayScreen.svelte`, `NumberGamePlayScreen.svelte`, `MoveSync`, `PlayPage.svelte`, and `SoundPlayer`; `tap-wobble` is new. The slot press, off-board release, retried final move, open request sequence, and mute behavior below replace only the listed M4 and M5 edge cases and keep every other behavior in this document.

M8 changes `NumberGamePlayScreen.svelte`, `NumberGameActionBar.svelte`, and `number-game-sounds.ts`; `remaining-action-suggestion` is new. The Reshuffle behavior below adds to the existing Number Game screen and action bar and keeps every other behavior in this document.

M9 adds the `games/colour-game` modules and registers the Colour Game in `create-browser-game-registry`. It also passes each save or result category to `describeDetails` so a Colour Game slot can show its difficulty without storing a second detail field. The Colour Game screen offers no undo, shuffle, helper, or move control in this milestone.

M10 changes `ColourGamePlayScreen.svelte` and `ColourGameBoard.svelte`; `colour-game-selection`, `colour-game-sounds`, and `pop-effect` are new. The board becomes interactive, a first selection highlights a group and previews its points without saving, and a second selection pops it and sends `{ type: 'pop', index }` through the shared save queue. Small pops of 2 to 4 tiles play the pop sound with no cheer words. The cheer for larger pops and the game-ending cheer or groan are not part of M10.

M11 changes `ColourGamePlayScreen.svelte`, `ColourGameBoard.svelte`, `colour-game-sounds`, `pop-effect`, `PointsPopUp.svelte`, and `describe-colour-game-details`. A pop of 5 or more tiles plays a big pop with a Chinese cheer and shows its words, a game-ending clear-bonus pop plays a cheer over bells, and a game-ending pop without a clear bonus plays the shared groan alone. The leaderboard formatter shows `board cleared` when no tiles remain. The Colour Game leaderboard, personal bests, broken saves, and reopened saves use the existing shared pages and routes and gain only the tests listed below.

## PUBLIC INTERFACE

### parseRoute

Signature: `parseRoute(path: string): Route`
Serves: SYS-1, SYS-7, SYS-25
Uses: CON-4 (`saveIdSchema`)
Does: Maps a browser URL pathname to a dashboard, game, play, outdated play link, or not-found route.
Edge cases:

- `/` -> returns `{ page: 'dashboard' }`
- `/games/:gameId`, `/games/:gameId/new`, `/games/:gameId/load`, or `/games/:gameId/high-scores` (with optional trailing slash) -> returns `{ page: 'game', gameId }`
- `/games/:gameId/slots/:slotNumber/saves/:saveId` with a slot of 1 or more and a lowercase UUID save ID -> returns `{ page: 'play', gameId, slotNumber, saveId }`
- `/games/:gameId/slots/:slotNumber` -> returns `{ page: 'outdated-play-link', gameId }` and opens no game
- Slot below 1, broken percent-encoding, unknown path, or malformed save ID -> returns `{ page: 'not-found' }`

Errors:

- None -> malformed or unknown paths always return `{ page: 'not-found' }` and never throw

### routePath

Signature: `routePath(route: PageRoute): string`
Serves: SYS-1, SYS-7, SYS-25
Uses: None
Does: Builds the canonical URL pathname for a `PageRoute` so `parseRoute(routePath(route))` round-trips to the same route.
Edge cases:

- `{ page: 'dashboard' }` -> returns `'/' `
- `{ page: 'game', gameId }` -> returns `'/games/:gameId'` with the game ID encoded
- `{ page: 'play', gameId, slotNumber, saveId }` -> returns the play path with the game ID and save ID encoded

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
Serves: SYS-2, SYS-26, SYS-28, SYS-29, SYS-30
Uses: CON-1 (same-origin HTTP fetch), CON-4 (`checkContractValue`, `apiErrorBodySchema`, `deviceIdSchema`)
Does: Validates `request.deviceId` against `deviceIdSchema` and `request.body` against `request.requestSchema` when supplied, sends the same-origin JSON HTTP request, and validates the JSON response against `responseSchema`.
Edge cases:

- `request.body` omitted -> sends no `content-type` header and no body
- `request.deviceId` provided -> sends `x-device-id` header after passing `deviceIdSchema`
- `DELETE` request -> sends no body and reads no success body when `requestWithoutBody` is used

Errors:

- `request.deviceId` or `request.body` fails its contract schema -> rejects with `Error` naming the contract mismatch without sending an HTTP request
- Network failure -> rejects with `NetworkError`
- Non-2xx response with a valid `ApiErrorBody` -> rejects with `ApiError(status, error, message, reason ?? null)`
- Non-2xx response without a valid `ApiErrorBody` -> rejects with `ApiError(status, 'unexpected-error', ..., null)`
- 2xx response is not JSON or fails `responseSchema` -> rejects with `Error` describing the contract mismatch

### requestWithoutBody

Signature: `requestWithoutBody(request: ApiRequest): Promise<void>`
Serves: SYS-7, SYS-26
Uses: CON-1 (same-origin HTTP fetch), CON-4 (`checkContractValue`, `apiErrorBodySchema`, `deviceIdSchema`)
Does: Sends a request whose successful answer has no body, such as deleting a save, and rejects with the same typed errors as `requestJson`.
Edge cases:

- Successful `204` answer -> resolves without reading a body
- Non-2xx answer with a valid error body -> rejects with the matching `ApiError`

Errors:

- Invalid outgoing device ID or body -> rejects locally without calling `fetch`
- Network failure, invalid error body, or non-2xx answer -> rejects with `NetworkError` or `ApiError`

### describeError

Signature: `describeError(error: unknown): string`
Serves: SYS-26, SYS-5, SYS-7
Uses: None
Does: Extracts a user-displayable message string from an `Error` instance or falls back to `String(error)`.
Edge cases:

- Non-Error thrown value -> returns `String(error)`

Errors:

- None

### listPlayerIds and createPlayer

Signature: `listPlayerIds(): Promise<readonly string[]>` and `createPlayer(playerId: string): Promise<string>`
Serves: SYS-2, SYS-26
Uses: CON-1 (`GET /api/players`, `POST /api/players`), CON-4 (`playerListResponseSchema`, `createPlayerRequestSchema`, `createPlayerResponseSchema`)
Does: Lists stored player IDs, and validates a new player ID locally before creating it and returning the stored ID.
Edge cases:

- No players -> resolves to `[]`
- Valid new name -> sends the request and returns the created `playerId`

Errors:

- Invalid player ID -> rejects locally without calling `fetch`
- Duplicate player ID in any letter case -> rejects with `ApiError(409, 'player-exists', ...)`
- Network failure or malformed server answer -> rejects with `NetworkError` or a contract `Error`

### listSlots

Signature: `listSlots(gameId: string): Promise<readonly SlotListing[]>`
Serves: SYS-3, SYS-8, SYS-28, SYS-32
Uses: CON-1 (`GET /api/games/:gameId/slots`), CON-4 (`slotListResponseSchema`)
Does: Fetches every configured slot in slot order, including readable and broken saves.
Edge cases:

- New installation -> resolves to the configured number of empty slots
- Broken save -> returned as a broken slot with its save ID and no summary

Errors:

- Network failure, API error, or invalid response shape -> rejects with `NetworkError`, `ApiError`, or a contract `Error`

### startGame

Signature: `startGame(request: StartGameRequest): Promise<OpenedSave>`
Serves: SYS-3, SYS-26, SYS-28
Uses: CON-1 (`POST /api/games/:gameId/slots/:slotNumber`), CON-4 (`startGameRequestSchema`, `openedSaveResponseSchema`), `getDeviceId`
Does: Checks the outgoing player and options body with `startGameRequestSchema`, then sends it for an empty slot with this device identity and returns the started save.
Edge cases:

- Empty slot -> returns the new save ID, state, move count 0, and this device as holder
- Slot filled by another request first -> rejects with `ApiError(409, 'slot-in-use', ...)`

Errors:

- Unknown game, slot, player, or invalid options -> rejects with the server `ApiError` carrying its code and message
- Network failure or malformed answer -> rejects with `NetworkError` or a contract `Error`

### openSave

Signature: `openSave(address: SaveAddress): Promise<OpenedSave>`
Serves: SYS-4, SYS-6, SYS-7, SYS-25, SYS-28
Uses: CON-1 (`POST /api/games/:gameId/slots/:slotNumber/saves/:saveId/open`), CON-4 (`openedSaveResponseSchema`), `getDeviceId`
Does: Loads the named save and moves its device lock to this device only after the server has read the state.
Edge cases:

- Readable save -> returns the state and the current move count
- Save ended, was deleted, or was replaced in its slot -> rejects with `ApiError(410, 'save-gone', ...)`
- Broken save -> rejects with `ApiError(500, 'broken-save', ...)` and the server leaves the lock alone

Errors:

- Network failure or malformed answer -> rejects with `NetworkError` or a contract `Error`

### deleteSave

Signature: `deleteSave(address: SaveAddress): Promise<void>`
Serves: SYS-7, SYS-8, SYS-28
Uses: CON-1 (`DELETE /api/games/:gameId/slots/:slotNumber/saves/:saveId`), `requestWithoutBody`
Does: Deletes only the save named by the game, slot, and save ID and resolves when the server answers `204`.
Edge cases:

- Readable or broken save -> deletes the named save and resolves
- Stale or missing save -> rejects with `ApiError(410, 'save-gone', ...)`

Errors:

- Network failure -> rejects with `NetworkError`

### sendMove

Signature: `sendMove(address: SaveAddress, move: unknown, moveNumber: number): Promise<MoveResponse>`
Serves: SYS-5, SYS-6, SYS-29
Uses: CON-1 (`POST /api/games/:gameId/slots/:slotNumber/saves/:saveId/moves`), CON-4 (`moveRequestSchema`, `moveResponseSchema`), `getDeviceId`
Does: Checks the outgoing move and move number body with `moveRequestSchema`, then sends it with this device identity and returns the applied or game over answer.
Edge cases:

- Next move -> returns `{ gameOver: false }` or the one recorded result
- Repeat move -> returns the server's applied answer without a second application

Errors:

- Wrong device -> `ApiError(409, 'opened-elsewhere', ...)`
- Stale save -> `ApiError(410, 'save-gone', ...)`
- Out-of-order move -> `ApiError(409, 'move-out-of-order', ...)`
- Rule refusal -> `ApiError(422, 'move-refused', ...)` with a reason
- Network failure or malformed answer -> `NetworkError` or a contract `Error`

### listHighScores

Signature: `listHighScores(gameId: string, category: string | null): Promise<readonly GameResult[]>`
Serves: SYS-9, SYS-26, SYS-30
Uses: CON-1 (`GET /api/games/:gameId/high-scores`), CON-4 (`highScoresResponseSchema`)
Does: Fetches ranked readable results, either across every category or for one category.
Edge cases:

- `category` is `null` -> requests every category and returns the server's order
- No finished games -> resolves to `[]`

Errors:

- Unknown game or category -> rejects with the server `ApiError`
- Network failure or malformed answer -> `NetworkError` or a contract `Error`

### listPersonalBests

Signature: `listPersonalBests(gameId: string, playerId: string): Promise<readonly GameResult[]>`
Serves: SYS-9, SYS-26, SYS-30
Uses: CON-1 (`GET /api/games/:gameId/personal-bests/:playerId`), CON-4 (`personalBestsResponseSchema`)
Does: Fetches one player's best readable result in each category.
Edge cases:

- Player has no finished games -> resolves to `[]`
- Player ID uses a different letter case -> the server returns the stored player's results

Errors:

- Unknown player or game -> rejects with the server `ApiError`
- Network failure or malformed answer -> `NetworkError` or a contract `Error`

### new MoveSync

Signature: `new MoveSync(sendMove: SendMove, nextMoveNumber: number, onStatusChange: SaveStatusListener): MoveSync`
Serves: SYS-5, SYS-6, SYS-29
Uses: `sendMove` (the injected browser API call)
Does: Creates a queue for one open save, starting at the server's move count and reporting every save status change.
Edge cases:

- New save -> no pending moves and status `saved`
- Queue already has moves -> sends them in order, one at a time

Errors:

- None during construction

### MoveSync.saveMove

Signature: `saveMove(move: unknown, options?: SaveMoveOptions): void`
Serves: SYS-5, SYS-29
Uses: `sendMove`
Does: Adds an already-applied move, with whether it ends the game, to the queue and starts sending when nothing else is in flight or waiting for a retry.
Edge cases:

- Sync stopped or finishing unwatched moves -> drops the move instead of saving it
- Several moves made quickly -> kept in order and sent one at a time
- Game-ending move fails with a retryable error and a later attempt receives `save-gone` -> the move is dropped, the status becomes `saved`, and no save-gone notice is shown, because the server may already have recorded the move and freed the slot
- Game-ending move receives `save-gone` on its first attempt -> status `save-gone`
- Move that does not end the game receives `save-gone` on any attempt -> status `save-gone`
- Treated game-ending move leaves later queued moves -> sending continues with the next move

Errors:

- None -> send failures are reported through the save status

### MoveSync.finishPendingMoves

Signature: `finishPendingMoves(): void`
Serves: SYS-5
Uses: `sendMove`
Does: Sends queued moves when the play screen closes without showing further status, and stops on the first failure instead of retrying.
Edge cases:

- No queued moves -> does nothing
- Retry timer waiting -> clears it and sends the queued move at once

Errors:

- None

### MoveSync.stop

Signature: `stop(): void`
Serves: SYS-5, SYS-6, SYS-7
Uses: None
Does: Stops sending and drops queued moves when the save must be reloaded or the page no longer holds a save.
Edge cases:

- Called more than once -> remains stopped and clears one retry timer only once

Errors:

- None

### MoveSync.hasUnsavedMoves

Signature: `get hasUnsavedMoves(): boolean`
Serves: SYS-5
Uses: None
Does: Reports whether any move has not yet reached the server.
Edge cases:

- Retry waiting or sending -> returns `true`
- All moves answered -> returns `false`

Errors:

- None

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
Serves: SYS-1, SYS-3, SYS-9, SYS-25, SYS-42
Uses: None
Does: Creates the unified browser game registry populated with the Number Game, the Block Game, and the Colour Game, including their categories and detail formatters.
Edge cases:

- Called on app startup -> registers `number-game` first, `block-game` second, and `colour-game` third
- Number Game -> categories Easy, Normal, Hard; Block Game -> the single category All games; Colour Game -> categories Easy, Normal, Hard

Errors:

- Duplicate ID during startup registration -> throws `Error`

### App

Signature: `Component<Record<string, never>>` (Svelte component `App.svelte`)
Serves: SYS-1, SYS-23, SYS-25, SYS-36
Uses: CON-1 (through child pages), `SoundToggle`
Does: Renders the persistent site header containing the `Game Dashboard` link to `/` and the mute control, resolves the current path via `startRouter`, `parseRoute`, and `createBrowserGameRegistry`, and mounts the dashboard, game, play, outdated play link, or not-found page with no sign-in UI.
Edge cases:

- Any page -> keeps the same `SoundToggle` in the header, so the mute control appears on the dashboard, game, play, outdated play link, and not-found pages
- Unknown URL path or unknown `gameId` -> renders `NotFoundPage` while keeping the header link back to `/`
- Play path whose save ID is not a lowercase UUID -> renders `NotFoundPage`
- Runtime render error in a child page -> caught by `<svelte:boundary>` and shows `Something went wrong` with `Try again` and `Dashboard` links

Errors:

- Child render error -> displayed in `role="alert"` via `describeError`

### SoundToggle

Signature: `Component<Record<string, never>>` (Svelte component `SoundToggle.svelte`)
Serves: SYS-16, SYS-23
Uses: `audio/sound-player` (`getSoundPlayer`, `muted`, `setMuted`)
Does: Renders one header button whose visible text and accessible name state the current sound state and the action, exposes the state with `aria-pressed`, and changes the shared player's device-local mute choice.
Edge cases:

- Sound on -> the button text and accessible name are `Sound on. Mute sound`, and `aria-pressed` is `false`
- Sound off -> the button text and accessible name are `Sound off. Unmute sound`, and `aria-pressed` is `true`
- Always -> the button holds only that phrase, with no icon or extra text, so its visible text and accessible name match
- Button used -> flips the shared player's choice, writes it to the device storage, and updates the text and pressed state
- Page reload with a stored off choice -> the button starts with `Sound off. Unmute sound` without another click
- Another device with its own storage -> the button starts with sound on

Errors:

- Device storage read or write fails -> the storage error propagates from the shared player instead of being swallowed

### startBrowserApp

Signature: `startBrowserApp(): void`
Serves: CON-13, SYS-34, SYS-37
Uses: `App.svelte` (mount the app), `./app.css` (page styles)
Does: Finds the `#app` element, mounts `App.svelte` into it, and, when built for production, produces the `apps/web/dist/index.html` entry with hashed scripts and styles plus the recorded sound clips as separate files for the release image.
Edge cases:

- `#app` present -> mounts the app into the element
- `#app` missing -> throws an `Error` naming the missing element
- Production build with `assetsInlineLimit: 0` -> emits the sound clips as separate files and hashed JavaScript and CSS
- Development build -> keeps the `/api` proxy for the local server

Errors:

- Missing `#app` element -> `Error` naming the element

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

Signature: `Component<{ readonly game: SavedBrowserGame }>` (Svelte component `GamePage.svelte`)
Serves: SYS-1, SYS-3, SYS-4, SYS-7, SYS-8, SYS-9, SYS-25, SYS-36
Uses: CON-1 (through `SaveSlotList`, `NewGameSetup`, `GameLeaderboard`), `navigate`
Does: Renders the game heading and description together with its leaderboard, save slots, and new-game setup; continuing a readable save or starting a game navigates to that save's play page.
Edge cases:

- Opened via `/games/number-game`, `/games/block-game`, or compatibility paths `/new`, `/load`, `/high-scores` -> shows the matching game page
- Empty slot selected -> replaces the description, leaderboard, and slot list with `NewGameSetup` for that slot, and returns to them when cancelled
- New game started -> navigates to `/games/:gameId/slots/:slotNumber/saves/:saveId`
- Readable save selected -> navigates to its play page
- Broken save -> remains in the slot list with its Delete control and cannot be continued
- Starting a game in a slot filled meanwhile -> shows the server message and keeps the setup open
- M1 page-level player picker -> replaced by the new-game setup flow, so the M1 GamePage assertions about that picker are superseded while the title, description, and no-sign-in checks remain

Errors:

- Slot list, leaderboard, personal best, or start failure -> shown inline in `role="alert"` without crashing the page

### PlayPage

Signature: `Component<{ readonly game: SavedBrowserGame; readonly slotNumber: number; readonly saveId: string }>` (Svelte component `PlayPage.svelte`)
Serves: SYS-1, SYS-4, SYS-5, SYS-6, SYS-7, SYS-25, SYS-29, SYS-36
Uses: CON-1 (`openSave`, `sendMove`), CON-2, CON-3, or CON-14 (through the game's play screen)
Does: Opens the named save and the game's lazy play screen together, builds a `MoveSync` from the returned move count, passes every accepted move to the queue, and shows the save status banner above the screen.
Edge cases:

- Save opens -> shows the game name, slot, player, current state, and the play screen
- Rapid Reload or Try again -> every open carries a sequence number, and only the latest open may set the save, build the sync, or update the save status
- An earlier open finishes after a newer one -> its save and status are ignored, so the newest request stays on screen
- Retry, opened-elsewhere, save-gone, or out-of-sync status -> shows the matching banner actions and disables the play screen once saving stops
- Save ended, was deleted, or was replaced -> shows the game over notice with Save Slots and Dashboard and no reload control
- API unreachable -> shows `Could not load slot N: <message>` with `Try again` and `Save Slots`
- Leaving with queued moves -> sends them once through `finishPendingMoves`; a browser unload with unsaved moves asks for confirmation
- Phone portrait (360 by 640) and laptop (1280 by 800) viewports -> the header, status, board, slots, and notices fit the viewport width without sideways scrolling

Errors:

- Open failure -> displayed in `role="alert"` with the retry and save slot actions
- Save failure -> reported through `MoveSync` and `SaveStatusBanner`

### NumberGameOptionsForm

Signature: `Component<NewGameOptionsFormProps>` (Svelte component `NumberGameOptionsForm.svelte`)
Serves: SYS-14
Uses: CON-2 (`DIFFICULTY_IDS`, `DIFFICULTY_PRESETS`)
Does: Offers Easy, Normal, and Hard with each preset's Add Numbers and hint counts, and submits the chosen difficulty to the new-game setup.
Edge cases:

- Opened for a new game -> Normal is chosen first
- Easy, Normal, or Hard chosen -> the form shows that preset's Add Numbers and hint counts
- Submitted -> calls `onSubmit({ difficulty })` with the chosen difficulty

Errors:

- None -> the schema for the start request is checked by `startGame`

### NumberGamePlayScreen

Signature: `Component<PlayScreenProps>` (Svelte component `NumberGamePlayScreen.svelte`)
Serves: SYS-5, SYS-10, SYS-11, SYS-12, SYS-13, SYS-14, SYS-15, SYS-16, SYS-24, SYS-29, SYS-41
Uses: CON-2 (parse a state, apply a match, Add Numbers, Reshuffle, a hint, and the stuck and game over checks), `remaining-action-suggestion`, `SoundPlayer`, `reduced-motion-preference`
Does: Reads the opened state, runs the board and action bar, applies every move locally through the Number Game rules, sends each accepted move to `saveMove`, and shows the matching feedback, sound, reduced-motion highlight, remaining-action message, and game over panel.
Edge cases:

- First tap -> selects the number and plays the select sound
- Same number tapped again -> deselects it and changes nothing else
- Two numbers that pair with line of sight -> clears them, shows the burst or static highlight, floating points, and cheer words, plays the match or stage-clear sound, and queues the match
- Refused pair -> clears the selection, flashes both cells, shows the refusal message, plays the wrong-match sound, and saves nothing
- Add Numbers accepted -> places the digits, spends one use, plays its sound, and queues `{ type: 'add-numbers' }`
- Reshuffle accepted -> shows the rearranged board, spends the one use, shows its feedback, plays the Reshuffle sound, and queues `{ type: 'reshuffle' }`
- Reshuffle spent -> the control is disabled, the board does not change, and no move is queued
- Reshuffle that ends the game -> passes the move to `saveMove` with `endsGame: true` and plays the game-over sound alone, like a match that ends the game
- Hint accepted -> highlights the pair, spends one hint, plays its sound, and queues `{ type: 'hint' }`
- Board cleared -> shows the stage-cleared message and plays the stage-clear sound
- No pair and both actions spent -> disables the board and shows the game over panel with the final score and stage and a reason naming Add Numbers and Reshuffle, while the move that ended the game plays the game-over sound and is passed to `saveMove` with `endsGame: true`
- No pair but Add Numbers or Reshuffle remains -> shows the remaining-action message until the player acts
- Sound muted -> plays no sound and shows no cheer words while the points stay visible, and the next cleared pair after unmuting plays and shows the cheer words again
- Reshuffle with sound muted -> still shows the rearranged board and its feedback, with no cheer words
- Device asks for reduced motion -> cleared cells keep a static highlight while the points and cheer words stay visible for the same time

Errors:

- Stored state fails the game check -> `parseGameState` throws and the error reaches the page error boundary
- A rule refusal -> shown as feedback; the local state and the save queue stay unchanged

### NumberGameBoard

Signature: `Component<{ readonly cells: readonly Cell[]; readonly width: number; readonly selectedIndex: CellIndex | null; readonly hintPair: CellPair | null; readonly rejectedPair: CellPair | null; readonly matchEffects: readonly MatchEffect[]; readonly reducedMotion: boolean; readonly disabled: boolean; readonly onTap: (index: CellIndex) => void }>` (Svelte component `NumberGameBoard.svelte`)
Serves: SYS-10, SYS-16, SYS-24
Uses: CON-2 (`rowOf`, `columnOf`, cell types)
Does: Draws every numbered cell as a button with its row and column in the accessible name, draws empty cells without a control, and marks selected, hinted, and refused cells.
Edge cases:

- Numbered cell -> a button labelled `Row R, column C: D` and pressed only while selected
- Empty cell -> a non-interactive empty square with no accessible name
- Hinted or refused pair -> both cells carry the matching marker
- Match effect present -> the effect is drawn over the cells at the positions taken before the match
- `disabled` true at game over -> every numbered cell stops accepting taps
- Reduced motion -> the cleared-pair effect shows a static highlight instead of moving bursts

Errors:

- None -> the board only presents the state and effects it was given

### NumberGameActionBar

Signature: `Component<{ readonly addNumbersLeft: number; readonly reshuffleLeft: number; readonly hintsLeft: HintAllowance; readonly hintsAllowed: boolean; readonly hintShown: boolean; readonly onAddNumbers: () => void; readonly onReshuffle: () => void; readonly onHint: () => void }>` (Svelte component `NumberGameActionBar.svelte`)
Serves: SYS-13, SYS-14, SYS-41
Uses: CON-2 (`HintAllowance`)
Does: Shows Add Numbers, Reshuffle, and Hint with their remaining uses and a note under each control, hiding Hint when the difficulty gives none. The controls wrap onto more rows on a narrow screen so the labels and notes never scroll sideways.
Edge cases:

- Add Numbers uses above zero -> button enabled, labelled with the count, and `(resets each stage)` shown under it
- Add Numbers uses at zero -> button disabled and labelled with 0 left
- Reshuffle use available -> button enabled, labelled `Reshuffle (1 left)`, and `(once per round)` shown under it
- Reshuffle spent -> button disabled, labelled `Reshuffle (0 left)`, and its note still shown
- Easy -> Hint shows `unlimited` with `(resets each stage)` under it
- Normal with hints left -> Hint enabled, shows the count left, and carries `(resets each stage)`
- Hard -> Hint and its note are not shown
- A hint is already on screen or no hints remain -> Hint disabled

Errors:

- None

### NumberGameMatchEffect

Signature: `Component<{ readonly effect: MatchEffect; readonly reducedMotion: boolean }>` (Svelte component `NumberGameMatchEffect.svelte`)
Serves: SYS-16, SYS-24
Uses: `PointsPopUp`
Does: Places the cleared-pair effect over the two cells and shows the points and cheer words, using moving bursts or a static highlight.
Edge cases:

- Normal motion -> both cells show an expanding burst
- Reduced motion -> both cells show a static highlight for the effect's time, and the points and words only fade
- Cheer words present -> shown beside the points, larger than the points
- No cheer words (muted) -> only the points are shown

Errors:

- None

### tapCell

Signature: `tapCell(state: GameState, selectedIndex: CellIndex | null, tappedIndex: CellIndex): TapOutcome`
Serves: SYS-10, SYS-11, SYS-29
Uses: CON-2 (`applyMatch` and the cell types)
Does: Turns one tap into a selection, deselection, accepted match, or refusal without changing the state itself.
Edge cases:

- No selection and a numbered cell -> `{ kind: 'selected', selectedIndex }`
- Same cell tapped again -> `{ kind: 'deselected' }`
- Empty or missing cell -> `{ kind: 'ignored' }`
- Second numbered cell -> the result of `applyMatch`, returned as `matched` or `refused`

Errors:

- None -> rule refusals are returned as `refused` with their reason

### TapOutcome

Fields:

- `{ kind: 'ignored' }` - an empty or missing cell was tapped
- `{ kind: 'selected'; selectedIndex: CellIndex }` - the first number is selected
- `{ kind: 'deselected' }` - the selected number was tapped again
- `{ kind: 'matched'; firstIndex: CellIndex; secondIndex: CellIndex; match: Extract<MatchResult, { accepted: true }> }` - the match was accepted
- `{ kind: 'refused'; firstIndex: CellIndex; secondIndex: CellIndex; reason: MatchRefusal }` - the rules refused the pair

### MatchEffect

Fields:

- `id`: `number` - tells apart effects shown at the same time
- `firstCell` and `secondCell`: `BoardPosition` - positions taken before the match
- `pointsEarned`: `number` - points this move added
- `cheerWords`: `string | null` - the spoken Chinese words of the cheer, or null when no cheer plays

### BoardPosition

Fields:

- `row`: `number` - zero-based board row
- `column`: `number` - zero-based board column

### remainingActionSuggestion

Signature: `remainingActionSuggestion(state: GameState): string | null`
Serves: SYS-15, SYS-41
Uses: CON-2 (`isStuck`), `GameState`
Does: Returns the message that names the Number Game actions still available when no pair has line of sight, or null when a pair exists or the game is over.
Edge cases:

- No pair and both actions remain -> `No pairs can see each other. Press Add Numbers or Reshuffle.`
- No pair and only Add Numbers remains -> `No pairs can see each other. Press Add Numbers.`
- No pair and only Reshuffle remains -> `No pairs can see each other. Press Reshuffle.`
- A pair has line of sight -> returns null
- No pair and both actions are spent -> returns null, because the game over panel explains the end

Errors:

- None

### NUMBER_GAME_SOUNDS and NumberGameSoundName

Signature: `NUMBER_GAME_SOUNDS: Readonly<Record<NumberGameSoundName, Sound>>` and `NUMBER_GAME_PRELOADED_SOUNDS: readonly Sound[]`
Serves: SYS-16, SYS-41
Uses: `audio/sound-player`, `audio/clip-sounds`, `audio/bell-tones`
Does: Maps each Number Game event to its tone, clip, or layered sound and lists every sound for preloading.
Edge cases:

- Select -> one short tone
- Match -> the shared cheer pool
- Wrong match -> the Mandarin `fan shu` clip
- Add Numbers and hint -> their own tone sequences
- Reshuffle -> its own short two-note rise
- Stage clear -> a run of bells layered over the cheer pool
- Game over -> the shared game-over clip pool

Fields:

- `NumberGameSoundName`: `'select' | 'matchShout' | 'wrongMatch' | 'addNumbers' | 'reshuffle' | 'hint' | 'stageClear' | 'gameOver'` - one sound per Number Game event

Errors:

- None

### BlockGameOptionsForm

Signature: `Component<NewGameOptionsFormProps>` (Svelte component `BlockGameOptionsForm.svelte`)
Serves: SYS-3
Uses: None
Does: Submits an empty options object, because the Block Game board has no choices to collect.
Edge cases:

- Submitted -> calls `onSubmit({})`
- The board is always 10 by 10 -> no option controls are shown

Errors:

- None -> the start request schema accepts only an empty options object

### BlockGamePlayScreen

Signature: `Component<PlayScreenProps>` (Svelte component `BlockGamePlayScreen.svelte`)
Serves: SYS-5, SYS-17, SYS-18, SYS-19, SYS-20, SYS-21, SYS-22, SYS-24, SYS-29, SYS-36
Uses: CON-3 (`parseGameState`, `applyPlacement`, `shapeFitsAnywhere`, `isGameOver`, shape and cell types), `block-game-selection` (`chooseSlot`, `previewPlacementForCell`, `placementMoveFor`, `describeDestination`), `drop-target` (`findDropTarget`, `grabOffsetFor`, `cellPitchOf`), `placement-preview` (`buildPlacementPreview`), `block-game-sounds`, `placement-refusal-messages`, `clear-effect`, `BlockGameBoard`, `BlockGameSlots`, `BlockGameClearEffect`, `SoundPlayer`, `reduced-motion-preference`
Does: Reads the opened state, runs the board and shape slots, places a shape by drag or by two selections, applies every placement locally through the Block Game rules, sends each accepted move to `saveMove`, passes the game over flag and motion preference to the slots, and shows the matching preview, feedback, sound, reduced-motion highlight, and game over panel.
Edge cases:

- Opened save -> parses the stored state and draws the fixed 10 by 10 board, score, streak, lines, and three shape slots
- Slot activated -> marks the slot selected, turns the board into destination cell buttons, and focuses the first destination cell for keyboard play
- Empty slot activated -> shows the `slot-empty` refusal message, marks the slot as returned, and saves nothing
- Same slot activated again -> clears the selection and returns the board to its non-interactive image
- Slot pointer press released inside `TAP_WOBBLE_PX` -> leaves the tap to `BlockGameSlots`, so exactly one selection happens and no second selection is started here
- Shape released outside the board after a drag -> cancels the drag, returns the shape to its slot, and leaves the selected slot and the save queue unchanged instead of selecting the slot again
- Destination cell focused -> shows the cells the selected shape would fill and any lines it would clear
- Destination cell chosen where the shape fits -> places the shape, clears the selection, shows the clear effect and points, plays the placement or line-clear sound, and queues `{ type: 'place-shape', slotIndex, topRow, leftColumn }`
- Destination cell chosen where the shape does not fit -> keeps the shape in its slot and the slot selected, shakes the slot or shows its static error border, shows the refusal message, plays the wrong-placement sound, and saves nothing
- Shape dragged over the board -> shows the same landing and line-clear preview and places on drop; leaving the board, cancelling the pointer, or leaving the window returns the shape without a move
- Last shape of a hand placed -> the three slots refill with the next fair hand at once
- Lines cleared -> score, streak, and lines update, the cleared cells show the flash or static highlight, and the cheer words appear with the points
- No remaining shape fits -> replaces the shape slots with the game over panel, so no slot control remains on screen, and shows the final score and lines cleared, while the move that ended the game plays the game over sound alone and is passed to `saveMove` with `endsGame: true`. `BlockGameSlots` still supports its `disabled` prop directly when it is mounted with `disabled: true`.
- Sound muted -> plays no sound and shows no cheer words while the points stay visible, and the next line clear after unmuting plays and shows the cheer words again
- Device asks for reduced motion -> cleared cells keep a static highlight for the effect's time while the points and cheer words stay visible
- Phone portrait (360 by 640) and laptop (1280 by 800) viewports -> the board and three slots stay inside the viewport width with no sideways scrolling

Errors:

- Stored state fails the game check -> `parseGameState` throws and the error reaches the page error boundary
- A rule refusal -> shown as feedback; the local state, the selection, and the save queue keep their places

### BlockGameBoard

Signature: `Component<{ readonly cells: readonly BoardCell[]; readonly preview: PlacementPreview | null; readonly previewColour: ShapeColour | null; readonly clearEffects: readonly ClearEffect[]; readonly selecting: boolean; readonly reducedMotion: boolean; readonly onPreviewCell: (position: BoardPosition | null) => void; readonly onChooseCell: (position: BoardPosition) => void; boardElement?: HTMLElement | undefined }>` (Svelte component `BlockGameBoard.svelte`)
Serves: SYS-17, SYS-20, SYS-21, SYS-24
Uses: CON-3 (`BOARD_SIZE`, `BoardCell`, `CellIndex`, `ShapeColour`), `block-game-selection` (`describeDestination`), `placement-preview` (`PlacementPreview`), `clear-effect` (`ClearEffect`), `BLOCK_COLOURS`, `BlockGameClearEffect`
Does: Draws the fixed board and, while a slot is selected, every cell as a destination button whose accessible name is built by `describeDestination`, together with fitting, blocked, and clearing previews and any clear effects.
Edge cases:

- `selecting` is true while a slot is selected and no drag is active -> every cell, empty or filled, is a destination button
- `selecting` is false while no slot is selected or a shape is being dragged -> the board stays one labelled image with 100 drawn cells and no cell controls, while a drag still shows its preview over those cells
- Slot selected -> every cell is a button labelled by `describeDestination` and marked `filled` when it holds a block
- Cell focused or pointed at -> calls `onPreviewCell` with its position, so the preview follows the destination
- Focus or pointer leaves the board -> calls `onPreviewCell(null)` and removes the preview
- Preview fits -> its covered cells show the shape colour as a ghost and every cell of a line it would clear shows the clear frame
- Preview does not fit -> its on-board cells show the blocked stripes and no line is framed
- Clear effect present -> the effect is drawn over the cells at the positions taken before the clear
- Reduced motion -> cleared cells show a static highlight instead of the moving flash

Errors:

- None -> the board only presents the state, preview, and effects it was given

### BlockGameSlots

Signature: `Component<{ readonly slots: ShapeSlots; readonly slotFits: readonly boolean[]; readonly selectedSlotIndex: number | null; readonly draggedSlotIndex: number | null; readonly returnedSlotIndex: number | null; readonly disabled: boolean; readonly reducedMotion: boolean; readonly onSelect: (slotIndex: number) => void; readonly onPickUp: (slotIndex: number, event: PointerEvent) => void }>` (Svelte component `BlockGameSlots.svelte`)
Serves: SYS-17, SYS-20, SYS-22, SYS-24
Uses: CON-3 (`getShape`, `ShapeId`, `ShapeSlots`), `BlockGameShape`, `describe-shape`
Does: Draws the three shape slots as buttons, exposes the selected slot, starts either a drag or a two-selection placement, and turns one slot press into at most one selection.
Edge cases:

- Occupied slot -> a button labelled `Slot N: <shape description>, drag it onto the board`
- Empty slot -> an activatable button labelled `Slot N: empty` with no shape drawn; activating it calls `onSelect`, and the play screen answers with its `slot-empty` refusal
- Selected slot -> pressed, and its label says it is selected and asks for a destination cell
- Shape fits nowhere yet -> the slot is faded and dashed and its label says `fits nowhere yet`
- Pointer press and release inside `TAP_WOBBLE_PX` -> the release selects the slot once, and the click the browser sends after it selects nothing
- Pointer press that moves beyond `TAP_WOBBLE_PX` -> the release selects nothing, and its click selects nothing, so a drag off the board cancels without toggling the selection
- Enter or Space -> selects or deselects the slot without a pointer and without a following click
- Empty slot -> a pointer click selects it, because no drag starts on an empty slot
- Screen-reader activation -> a click without a pointer press selects the slot
- Every slot carries one `aria-label` on its list item, and the button takes its accessible name from that label through `aria-labelledby`, so no label is duplicated; the slot list carries no `data-select-handler` attribute
- Returned slot -> shakes with the animation, or keeps a static error border with no shake when `reducedMotion` is true
- `disabled` true -> every slot button is disabled and starts neither a drag nor a selection, so a caller can keep the slots visible but inert

Errors:

- None

### BlockGameShape

Signature: `Component<{ readonly shapeId: ShapeId; readonly cellSize: string; readonly gap: string }>` (Svelte component `BlockGameShape.svelte`)
Serves: SYS-18
Uses: CON-3 (`getShape`), `BLOCK_COLOURS`
Does: Draws only the blocks of one fixed shape, at the requested cell size and gap, in the catalogue colour.
Edge cases:

- Known shape ID -> draws its own cells inside its bounding box and nothing else
- Holder supplies the accessible name -> the drawing itself is hidden from assistive technology

Errors:

- Unknown shape ID -> `getShape` throws `RangeError`, because a caller must hold a validated shape ID

### BlockGameClearEffect

Signature: `Component<{ readonly effect: ClearEffect; readonly reducedMotion: boolean }>` (Svelte component `BlockGameClearEffect.svelte`)
Serves: SYS-21, SYS-22, SYS-24
Uses: `PointsPopUp`
Does: Places the cleared-cell effect and the points over the board, using a moving flash or a static highlight.
Edge cases:

- Normal motion -> every cleared cell shows the expanding flash
- Reduced motion -> every cleared cell keeps a static highlight for the effect's time
- Cheer words present -> shown beside the floating points
- No cheer words (muted) -> only the points are shown

Errors:

- None

### chooseSlot

Signature: `chooseSlot(slots: ShapeSlots, current: SlotSelection | null, slotIndex: number): SlotChoice`
Serves: SYS-17, SYS-20
Uses: CON-3 (`ShapeSlots`, `ShapeId`)
Does: Turns a slot activation into a new selection, a deselection, or a refusal without changing the game state.
Edge cases:

- Slot holds a shape and is not selected -> `{ kind: 'selected', selection }`
- Slot is the current selection -> `{ kind: 'deselected' }`
- Another filled slot is activated while one is selected -> switches to the new slot
- Slot is empty -> `{ kind: 'refused', reason: 'slot-empty' }`
- Index outside 0 to 2 or not an integer -> `{ kind: 'refused', reason: 'slot-out-of-range' }`

Errors:

- None -> every refusal is returned as a value

### SlotSelection and SlotChoice

Fields:

- `SlotSelection`: `slotIndex: number` and `shapeId: ShapeId` - the chosen shape slot and the shape it holds
- `SlotChoice`: `{ kind: 'selected'; selection: SlotSelection } | { kind: 'deselected' } | { kind: 'refused'; reason: 'slot-empty' | 'slot-out-of-range' }`

### TAP_WOBBLE_PX and isPastTapWobble

Signature: `TAP_WOBBLE_PX = 8` and `isPastTapWobble(pointerStart: ScreenPoint, pointer: ScreenPoint): boolean`
Serves: SYS-20
Uses: `drop-target` (`ScreenPoint`)
Does: Reports whether a pointer has moved far enough from where its press started to count as a drag instead of a tap.
Edge cases:

- A move of exactly `TAP_WOBBLE_PX` on one axis -> `false`, because a tap may wobble up to the limit
- A move just beyond `TAP_WOBBLE_PX` on either axis or on both -> `true`
- No movement -> `false`

Errors:

- None

### previewPlacementForCell

Signature: `previewPlacementForCell(board: BoardGrid, shapeId: ShapeId, position: BoardPosition): PlacementPreview`
Serves: SYS-20
Uses: CON-3 (`getShape`, `shapeFitsAt`, `linesClearedByPlacement`)
Does: Builds the landing and line-clear preview with the top-left of the shape's bounding box on the chosen cell, without throwing when the shape would leave the board.
Edge cases:

- Shape fits -> covered cells and every cell of the rows and columns it would clear
- Shape would cover a filled cell or leave the board -> `fits: false`, only the on-board covered cells, and no clearing cells
- Any position on the board -> returns a preview

Errors:

- None -> an impossible destination is reported as `fits: false`

### placementMoveFor

Signature: `placementMoveFor(selection: SlotSelection, position: BoardPosition): BlockGameMove`
Serves: SYS-5, SYS-29
Uses: CON-3 (`BlockGameMove`)
Does: Builds the place-shape move for the selected slot and chosen destination cell.
Edge cases:

- Any position -> `{ type: 'place-shape', slotIndex, topRow: position.row, leftColumn: position.column }`

Errors:

- None

### describeDestination

Signature: `describeDestination(position: BoardPosition): string`
Serves: SYS-20
Uses: None
Does: Names a destination cell for assistive technology.
Edge cases:

- `{ row: 2, column: 3 }` -> `Row 3, column 4`

Errors:

- None

### buildPlacementPreview

Signature: `buildPlacementPreview(board: BoardGrid, shapeId: ShapeId, target: DropTarget): PlacementPreview`
Serves: SYS-20
Uses: CON-3 (`getShape`, `cellIndexAt`, `shapeFitsAt`, `linesClearedByPlacement`)
Does: Builds the landing and line-clear preview for a drag drop whose target keeps the whole shape on the board.
Edge cases:

- Shape fits -> covered cells and clearing cells
- Shape covers a filled cell -> `fits: false` and no clearing cells
- Target keeps the shape on the board -> never returns `null`

Errors:

- Target would put any part of the shape off the board -> throws `RangeError`

### PlacementPreview

Fields:

- `coveredCellIndexes`: `readonly CellIndex[]` - every cell the shape's blocks would land on
- `fits`: `boolean` - whether the shape may be placed there
- `clearingCellIndexes`: `readonly CellIndex[]` - every cell of the rows and columns that would clear, or empty when the shape does not fit

### cellPitchOf

Signature: `cellPitchOf(metrics: BoardMetrics): number`
Serves: SYS-20
Uses: None
Does: Returns the distance from the start of one board cell to the start of the next.
Edge cases:

- Measured board -> the cell width plus one grid line, shared across the 10 columns

Errors:

- None

### grabOffsetFor

Signature: `grabOffsetFor(shape: ShapeBox, cellPitchPx: number, pointerType: string): ScreenPoint`
Serves: SYS-20
Uses: None
Does: Says where a pointer holds the dragged shape, measured from the shape's top-left corner.
Edge cases:

- Mouse or pen -> the middle of the shape
- Touch -> the bottom middle, lifted above the finger by `TOUCH_LIFT_PX`

Errors:

- None

### findDropTarget

Signature: `findDropTarget(metrics: BoardMetrics, shape: ShapeBox, shapeTopLeft: ScreenPoint): DropTarget | null`
Serves: SYS-20
Uses: CON-3 (`BOARD_SIZE`)
Does: Snaps a dragged shape to the board cell its top-left corner is nearest, or returns `null` when its middle is not over the board.
Edge cases:

- Shape near an edge -> pulled fully back onto the board
- Shape's middle off the board -> `null`
- Shape further than one cell past an edge of the board -> `null`

Errors:

- None

### ScreenPoint, BoardMetrics, ShapeBox, DropTarget, and TOUCH_LIFT_PX

Fields:

- `ScreenPoint`: `x: number` and `y: number` - a point in CSS pixels from a pointer event
- `BoardMetrics`: `left: number`, `top: number`, `innerWidth: number`, and `gridLinePx: number` - where the board cells are on the screen and how wide one grid line is
- `ShapeBox`: `width: number` and `height: number` - the shape's bounding box in cells
- `DropTarget`: `topRow: number` and `leftColumn: number` - the board position for the top-left of the shape's bounding box
- `TOUCH_LIFT_PX`: `number` - the distance a touch drag is lifted above the finger

### describeShape

Signature: `describeShape(shape: BlockShape): string`
Serves: SYS-20
Uses: CON-3 (`BlockShape`)
Does: Builds a short spoken shape description, such as `4 blocks, 2 wide, 2 tall`, for a slot's accessible name.
Edge cases:

- One block -> `1 block, 1 wide, 1 tall`
- Several blocks -> the count followed by `blocks` and the bounding-box width and height

Errors:

- None

### BLOCK_GAME_SOUNDS, BlockGameSoundName, and BLOCK_GAME_PRELOADED_SOUNDS

Signature: `BLOCK_GAME_SOUNDS: Readonly<Record<BlockGameSoundName, Sound>>` and `BLOCK_GAME_PRELOADED_SOUNDS: readonly Sound[]`
Serves: SYS-22
Uses: `audio/sound-player`, `audio/clip-sounds`, `audio/bell-tones`
Does: Maps each fixed Block Game event to its sound and lists every sound the play screen preloads.
Edge cases:

- Shape picked up -> one short tone
- Shape placed without a clear -> the wooden knock clip
- Shape refused -> the wrong-placement tone pair
- Game over -> the shared game-over clip pool
- Line clear -> `lineClearSound` for the current lines and streak

Fields:

- `BlockGameSoundName`: `'pickUp' | 'place' | 'invalidDrop' | 'gameOver'` - one sound per fixed Block Game event

Errors:

- None

### lineClearSound

Signature: `lineClearSound(clearedLineCount: number, streak: number): Sound`
Serves: SYS-21, SYS-22
Uses: `audio/sound-player`, `audio/clip-sounds`, `audio/bell-tones`
Does: Layers a shared cheer over a rising run of bells, with one more bell for each extra line and for a streak of 2 or more, so bigger clears sound bigger.
Edge cases:

- One line with no streak -> at least one bell under the cheer
- Several lines or a streak of 2 or more -> more bells, up to the five-note run
- Muted device -> `SoundPlayer.play` returns no words and starts no audio

Errors:

- None

### BLOCK_COLOURS

Signature: `BLOCK_COLOURS: Readonly<Record<ShapeColour, string>>`
Serves: SYS-18
Uses: CON-3 (`ShapeColour`)
Does: Holds the display colour for each block colour index so a shape's blocks keep their colour on the board, in a slot, and while dragged.
Edge cases:

- Every colour index 0 to 7 -> one fixed CSS colour
- Filled cells are also raised -> colour is not the only way to tell a block from an empty cell

Errors:

- None

### ClearEffect

Fields:

- `id`: `number` - tells apart effects shown at the same time
- `clearedCells`: `readonly BoardPosition[]` - every cell emptied by the cleared lines
- `pointsAt`: `BoardPosition` - the middle of the placed shape, where the points float up
- `pointsEarned`: `number` - points this placement added
- `cheerWords`: `string | null` - the spoken Chinese words of the cheer, or null when no cheer plays

### PLACEMENT_REFUSAL_MESSAGES

Signature: `PLACEMENT_REFUSAL_MESSAGES: Readonly<Record<PlacementRefusal, string>>`
Serves: SYS-20
Uses: CON-3 (`PlacementRefusal`)
Does: Holds the readable refusal message shown for each placement refusal reason.
Edge cases:

- Each refusal reason -> one plain sentence naming why the shape cannot go there
- Game over -> says the game is over

Errors:

- None

### describeColourGameDetails

Signature: `describeColourGameDetails(details: SummaryDetails, category?: string): readonly DetailField[]`
Serves: SYS-3, SYS-8, SYS-9, SYS-30
Uses: CON-14 (`parseSummaryDetails`, `isDifficultyId`), `colour-difficulty-labels`
Does: Formats a Colour Game summary into its tiles-left and difficulty fields for a save slot, leaderboard row, or personal best.
Edge cases:

- Tiles left above 0 -> shows `Tiles left` with that number and `Difficulty` with the category label
- Tiles left 0 -> shows `Tiles left` as `board cleared` and `Difficulty` with the category label
- Extra or missing detail fields or a wrong type -> `parseSummaryDetails` throws before any row is shown

Errors:

- Category is not `easy`, `normal`, or `hard` -> throws an `Error` naming the category
- Details fail the Colour Game summary check -> the error from `parseSummaryDetails` propagates

### ColourGameOptionsForm

Signature: `Component<NewGameOptionsFormProps>` (Svelte component `ColourGameOptionsForm.svelte`)
Serves: SYS-3, SYS-42
Uses: CON-14 (`DIFFICULTY_IDS`, `DIFFICULTY_PRESETS`, `COLOUR_DEFINITIONS`)
Does: Offers Easy, Normal, and Hard with each preset's colour count and colour names, chooses Normal first, and submits the chosen difficulty to the new-game setup.
Edge cases:

- Opened for a new game -> Normal is chosen first
- Easy, Normal, or Hard chosen -> the form shows that preset's 3, 4, or 5 colours by name
- Submitted -> calls `onSubmit({ difficulty })` with the chosen difficulty

Errors:

- None -> the server checks the start request options and returns `invalid-options` for an unknown difficulty

### ColourGamePlayScreen

Signature: `Component<PlayScreenProps>` (Svelte component `ColourGamePlayScreen.svelte`)
Serves: SYS-1, SYS-4, SYS-5, SYS-24, SYS-29, SYS-36, SYS-42, SYS-43, SYS-44, SYS-45, SYS-46
Uses: CON-14 (`parseGameState`, `applyPop`, `isGameOver`, `BOARD_WIDTH`, `rowOf`, `columnOf`, `DIFFICULTY_PRESETS`), `StatusBar`, `ColourGameBoard`, `ColourGameLegend`, `GameOverPanel`, `getSoundPlayer`, `createReducedMotionPreference`, `createTimedValue`, `createTimedList`, `selectTile`, `COLOUR_GAME_SOUNDS`, `COLOUR_GAME_PRELOADED_SOUNDS`
Does: Reads the opened Colour Game state, runs the two-selection group pop on the board, saves every accepted pop through the shared move queue, chooses the pop or game-ending sound, and shows the score, tiles left, difficulty, legend, group preview, falling board, points, clear bonus, cheer words, reduced-motion feedback, and game over panel.
Edge cases:

- Valid opened state -> shows the saved board, score, tiles left, and difficulty without changing them
- First selection of a tile in a group of 2 or more -> highlights the whole side-connected group, shows `2 tiles worth 10 points` in its feedback line for that group's count and points, plays the selection tone, and saves nothing
- Second selection of any tile in the highlighted group -> applies the pop, updates the board, score, and tiles left, shows the points, saves `{ type: 'pop', index }`, and plays the pop sound
- Selection of a tile in another valid group -> moves the highlight and preview without popping or saving
- Isolated tile or a tile with only diagonal same-colour neighbours -> clears the highlight, marks the tile, shows its message, plays the shared wrong-match sound, and saves nothing
- Empty cell -> clears the highlight and points preview and saves nothing
- A pop of 2 to 4 tiles -> plays the pop sound and shows no cheer words
- A pop of 5 or more tiles -> plays the big pop with a Chinese cheer and shows the cheer's Chinese words beside the points for about two seconds
- Pop that ends the game with a clear bonus -> plays the clear-bonus pop, a Chinese cheer over a run of bells, instead of the pop sound, shows the cheer's words, and keeps the clear bonus visible
- Pop that ends the game without a clear bonus -> plays the shared game-over groan alone, with no pop sound, no cheer, and no cheer words
- Sound muted -> starts no sound and shows no cheer words while the points and any clear bonus stay visible, and the next unmuted big pop plays and shows its words again
- After a pop -> remaining tiles fall in their columns and fully empty columns close before the screen shows the board
- Pop that ends the game -> adds the clear bonus to the score, shows the final score with the tiles left or board cleared and the clear bonus, sends the pop with `endsGame: true`, plays the clear-bonus pop or the groan by the clear-bonus rule, and shows the new-game and dashboard choices
- Game left in progress -> stays in its slot and reopens with the same board, score, tiles left, difficulty, and generator state
- Reduced motion -> the popped tiles keep a static highlight and the points, clear bonus, and cheer words stay visible for the same time, with the shake and burst removed or reduced
- No undo, shuffle, or helper control -> none is offered at any point
- Phone portrait (360 by 640) and laptop (1280 by 800) viewports -> the board fits the viewport width without sideways scrolling

Errors:

- Stored state fails the game check -> `parseGameState` throws and the error reaches the page error boundary
- A refused pop -> the screen keeps the state unchanged, shows the refusal, and saves nothing
- An index outside the board -> the board only reports in-range cells, and `selectTile` throws `RangeError` before any pop is applied

### ColourGameBoard

Signature: `Component<{ readonly cells: readonly (ColourId | null)[]; readonly selectedGroup: readonly CellIndex[]; readonly refusedIndex: CellIndex | null; readonly popEffects: readonly PopEffect[]; readonly reducedMotion: boolean; readonly gameOver: boolean; readonly onSelect: (index: CellIndex) => void }>` (Svelte component `ColourGameBoard.svelte`)
Serves: SYS-24, SYS-36, SYS-42, SYS-43, SYS-44, SYS-46
Uses: CON-14 (`BOARD_WIDTH`, `rowOf`, `columnOf`, `COLOUR_DEFINITIONS`), `PointsPopUp`, `PopEffect`
Does: Draws the fixed 10 by 10 grid with grid lines, one button per cell, filled-tile symbols and colour-name tooltips, row-and-column accessible names, the highlighted group, the refused tile, and the pop effects.
Edge cases:

- Filled tile at row 3 column 2 -> accessible name `Red filled circle, row 3 column 2` and the colour name `Red` as its tooltip
- Empty cell left by a pop -> a button named `Empty, row 3 column 2` that reports its index when selected and shows no colour symbol or tooltip
- All 100 cells -> focusable buttons in reading order, whether filled or empty
- Selected group -> every tile in the group carries the highlight
- Pop effect -> `+points` appears above the middle of the popped group with any clear bonus and Chinese cheer words, and the popped cells keep a static highlight under reduced motion
- Refused tile -> a shake under normal motion and a static error mark under reduced motion
- Game over -> every cell button is disabled
- Hovered or focused filled tile -> its colour name is shown
- Phone portrait and laptop viewports -> the grid fits the available width without sideways scrolling

Errors:

- None -> the board only presents the cells and effects it was given

### ColourGameLegend

Signature: `Component<{ readonly colours: readonly ColourId[] }>` (Svelte component `ColourGameLegend.svelte`)
Serves: SYS-42
Uses: CON-14 (`COLOUR_DEFINITIONS`)
Does: Lists every colour in play with its fixed symbol and colour name.
Edge cases:

- Easy -> Red, Blue, and Green
- Normal -> Red, Blue, Green, and Yellow
- Hard -> Red, Blue, Green, Yellow, and Purple

Errors:

- None

### selectTile

Signature: `selectTile(state: GameState, selectedGroup: readonly CellIndex[] | null, index: CellIndex): SelectionOutcome`
Serves: SYS-43
Uses: CON-14 (`findTileGroup`, `groupPoints`)
Does: Turns one tile selection into a group highlight, a pop move for the highlighted group, a cleared preview for an empty cell, or a refusal for an isolated tile.
Edge cases:

- Empty cell -> `{ kind: 'cleared' }`, so the screen drops the highlight and points preview
- Group of 2 or more and no group highlighted -> `{ kind: 'highlighted', group, points }`
- Selected tile belongs to the highlighted group -> `{ kind: 'popped', group, points, move: { type: 'pop', index } }`
- Group of 2 or more in another group -> `{ kind: 'highlighted', group, points }`, so the highlight moves without a pop
- One-tile group, including a tile with only diagonal same-colour neighbours -> `{ kind: 'refused', reason: 'isolated-tile', index }`
- Preview -> uses `groupPoints(group.indexes.length)` so the count and points always match the pop rule

Errors:

- Index outside 0 to 99 -> throws `RangeError` because the board cannot report such a cell

### COLOUR_GAME_SOUNDS, ColourGameSoundName, and COLOUR_GAME_PRELOADED_SOUNDS

Signature: `COLOUR_GAME_SOUNDS: Readonly<Record<ColourGameSoundName, Sound>>` and `COLOUR_GAME_PRELOADED_SOUNDS: readonly Sound[]`
Serves: SYS-46
Uses: `audio/sound-player` (`layeredSound`, `toneSound`), `audio/clip-sounds` (`CHEER_SOUND`, `GAME_OVER_SOUND`, `WOOD_KNOCK_SOUND`, `WRONG_MATCH_SOUND`), `audio/bell-tones`
Does: Maps each Colour Game event to its tone, clip, or layered sound and lists every sound for preloading.
Edge cases:

- Select -> one short tone
- Pop of 2 to 4 tiles -> the existing `WOOD_KNOCK_SOUND` clip with no cheer and no cheer words
- Pop of 5 or more tiles -> `WOOD_KNOCK_SOUND` layered under the shared `CHEER_SOUND`, so the pop is heard with a Chinese cheer and its words
- Game-ending pop with a clear bonus -> a run of bells layered under the shared `CHEER_SOUND`, in place of the pop sound
- Game-ending pop without a clear bonus -> the shared `GAME_OVER_SOUND` groan alone
- Wrong match -> the shared Mandarin `fan shu` clip
- Preload list -> contains every recorded clip used by these sounds and no unneeded clip

Fields:

- `ColourGameSoundName`: `'select' | 'pop' | 'bigPop' | 'clearBonusPop' | 'wrongMatch' | 'gameOver'` - one sound per Colour Game event

Errors:

- None -> the sounds are fixed at module load

### PopEffect

Fields:

- `id`: `number` - identity used to remove one effect when its time ends
- `poppedCells`: `readonly BoardPosition[]` - the board positions of the popped tiles
- `pointsAt`: `BoardPosition` - the cell above which the points appear
- `pointsEarned`: `number` - the group points shown by the effect
- `clearBonus`: `number` - the clear bonus shown with the effect, or 0 when the pop ends no game
- `cheerWords`: `string | null` - the Chinese words of the cheer that played, or null when no cheer plays

### SelectionOutcome

Fields:

- `{ kind: 'cleared' }` - an empty cell cleared the highlight and preview
- `{ kind: 'highlighted'; group: TileGroup; points: number }` - the selected group and its pop points
- `{ kind: 'popped'; group: TileGroup; points: number; move: ColourGameMove }` - the highlighted group to pop and its move
- `{ kind: 'refused'; reason: 'isolated-tile'; index: CellIndex }` - the tile cannot form a group

### createReducedMotionPreference

Signature: `createReducedMotionPreference(): { readonly reduced: boolean; dispose(): void }`
Serves: SYS-24
Uses: `window.matchMedia('(prefers-reduced-motion: reduce)')`
Does: Reports the device reduced-motion preference and updates it when the device setting changes, until `dispose` removes the listener.
Edge cases:

- Device asks for reduced motion -> `reduced` is `true`
- Device does not ask for reduced motion -> `reduced` is `false`
- Setting changes while the screen is open -> `reduced` follows the new value
- `dispose` called -> the listener is removed and later changes no longer update it

Errors:

- None

### getSoundPlayer

Signature: `getSoundPlayer(): SoundPlayer`
Serves: SYS-16, SYS-23
Uses: `SoundPlayer` constructor with `window.localStorage`, `new AudioContext`, an HTTPS clip fetch, and a random option chooser
Does: Returns the one shared `SoundPlayer` of the page, creating it on the first call with the browser's device storage, and returns the same instance to the mute control and every play screen afterwards.
Edge cases:

- First call -> creates the player, which reads the device mute choice from storage
- Later calls -> return the same player, so the header control and every game hear one mute choice
- Page reload -> a new page module creates a new player that reads the stored choice again

Errors:

- Device storage cannot be read on the first call -> the storage error propagates instead of starting a player with a guessed choice

### SoundPlayer

Signature: `new SoundPlayer(environment: SoundPlayerEnvironment): SoundPlayer` with `readonly muted: boolean`, `setMuted(muted: boolean): void`, `preload(sounds: readonly Sound[]): void`, and `play(sound: Sound): string | null`
Serves: SYS-16, SYS-23
Uses: `storage`, `createAudioContext`, `fetchClipBytes`, `chooseOptionIndex` from `SoundPlayerEnvironment`
Does: Plays tones, recorded clips, a random choice from a pool, or layered sounds through one shared audio context, returns the Chinese words spoken by any clips that were picked, keeps the mute choice in the device storage, and stops every started sound when the device is muted.
Edge cases:

- Sound on -> starts or resumes the audio context and plays the sound
- Stored mute choice -> a new player on the same storage starts with that choice
- Separate device storage -> a player on another storage starts with sound on whatever another device chose
- Muted -> returns `null` and starts no sound, and the next play after `setMuted(false)` plays normally
- `setMuted` -> writes the choice to the device storage at once
- `setMuted(true)` while clips or tones are playing -> each started source stops at once and is forgotten
- `setMuted(true)` while tones are scheduled to start later, such as bell overtones -> they are stopped before they sound
- `setMuted(false)` -> a stopped sound does not resume; the next `play` starts normally
- A source ends on its own -> it is forgotten, so a later mute affects only sounds still playing
- Clip -> fetched and decoded once, then played from memory
- One-of -> picks one option with `chooseOptionIndex` and plays it
- Layered -> plays every layer and collects the spoken words in order
- Spoken cheer words -> returned as one space-separated string so the board can show them

Errors:

- Device storage read or write fails -> propagates the storage error instead of silently losing the choice
- Clip fetch or decode fails -> logs the error and leaves the screen usable; the next play may retry
- A started source refuses to stop on mute -> logs the error and stops the remaining sources
- No option at the chosen index -> throws `Error`, because the chooser broke its range
- `oneOfSound([])` -> throws `Error` when the sound is built

### SoundPlayerEnvironment

Fields:

- `storage`: `Storage` - keeps the device mute choice
- `createAudioContext`: `() => AudioContext` - makes the browser audio context on the first play
- `fetchClipBytes`: `(url: string) => Promise<ArrayBuffer>` - loads a recorded clip
- `chooseOptionIndex`: `(optionCount: number) => number` - picks one option from a one-of sound from 0 up to, but not including, `optionCount`

### Tone, ClipSound, and the other sound types

Fields:

- `Tone`: `frequencyHz: number`, `waveform: OscillatorType`, `peakGain: number`, `startSeconds: number`, and `fadeSeconds: number` - one plain tone inside a sound cue
- `ToneSound`: `kind: 'tones'` and `tones: readonly Tone[]` - tones played together
- `ClipSound`: `kind: 'clip'`, `url: string`, `gain: number`, and `spokenWords: string | null` - one recorded clip, its loudness, and the words it says
- `OneOfSound`: `kind: 'one-of'` and `options: readonly Sound[]` - one sound picked at random each time
- `LayeredSound`: `kind: 'layered'` and `layers: readonly Sound[]` - sounds started together
- `Sound`: `ToneSound | ClipSound | OneOfSound | LayeredSound`

### toneSound

Signature: `toneSound(tones: readonly Tone[]): ToneSound`
Serves: SYS-16
Uses: `Tone` and `ToneSound`
Does: Builds a sound from plain tones.
Edge cases:

- One or more tones -> every tone starts at its own offset and fades for its own time
- Empty list -> builds a tone sound that plays nothing

Errors:

- None

### clipSound

Signature: `clipSound(url: string, gain = 1): ClipSound`
Serves: SYS-16
Uses: `ClipSound`
Does: Builds a recorded clip with the given loudness and no spoken words.
Edge cases:

- `gain` omitted -> plays the file at its own loudness, 1
- `gain` above 1 -> plays louder

Errors:

- None

### spokenClipSound

Signature: `spokenClipSound(url: string, spokenWords: string): ClipSound`
Serves: SYS-16
Uses: `ClipSound`
Does: Builds a recorded clip that also carries the Chinese words it says, so the board can show them.
Edge cases:

- Played with sound on -> `SoundPlayer.play` returns the words
- Played while muted -> returns `null` and shows no words

Errors:

- None

### oneOfSound

Signature: `oneOfSound(options: readonly Sound[]): OneOfSound`
Serves: SYS-16
Uses: `Sound` and `OneOfSound`
Does: Builds a sound that picks one option at random each time it plays.
Edge cases:

- One option -> that option always plays
- Several options -> `chooseOptionIndex` picks one

Errors:

- Empty list -> throws `Error`, because a pool with nothing to play is a mistake

### layeredSound

Signature: `layeredSound(layers: readonly Sound[]): LayeredSound`
Serves: SYS-16
Uses: `Sound` and `LayeredSound`
Does: Builds a sound that starts every layer together, such as a cheer over a run of bells.
Edge cases:

- Several layers -> all start together and their spoken words are collected in order
- Empty list -> builds a layered sound that plays nothing

Errors:

- None

### CHEER_SOUND, GAME_OVER_SOUND, and WRONG_MATCH_SOUND

Fields:

- `CHEER_SOUND`: `OneOfSound` - every cheer clip, each carrying its Chinese words
- `GAME_OVER_SOUND`: `OneOfSound` - every game-over clip
- `WRONG_MATCH_SOUND`: `ClipSound` - the Mandarin `fan shu` clip

### bellTones

Signature: `bellTones(frequencyHz: number, startSeconds: number, peakGain: number, ringSeconds: number): Tone[]`
Serves: SYS-16
Uses: `Tone`
Does: Returns a main tone and a quiet overtone that fades sooner, so the sound rings like a bell instead of a beep.
Edge cases:

- Any note -> the overtone sits at about 2.76 times the main frequency with a tenth of its peak gain
- Ring time -> the overtone fades in about a third of the main ring time

Errors:

- None

### findClipCreditProblems

Signature: `findClipCreditProblems(markdown: string, clipFileNames: readonly string[]): readonly string[]`
Serves: SYS-39
Uses: None
Does: Reads the markdown sound credits table and returns one readable problem for each recorded clip with no row or a row missing its source, author, licence, or change, and for a document that names neither `Wikimedia Commons` nor a `commons.wikimedia.org` source URL; returns an empty list when the document is complete.
Edge cases:

- Complete table with one row per clip and either `Wikimedia Commons` or a `commons.wikimedia.org` source URL named in the document -> returns `[]`
- Clip file with no table row -> returns one problem naming the file
- Row with a blank source, author, licence, or change -> returns one problem naming the file and the missing column
- Document that names neither `Wikimedia Commons` nor a `commons.wikimedia.org` source URL -> returns one problem even when every clip has a complete row
- Several empty columns in one row -> returns one problem for each missing column
- No recorded clips -> checks only the Wikimedia Commons statement
- Markdown without a credits table or with a malformed row -> returns a problem instead of throwing

Errors:

- None -> every problem is returned as a value and the check never throws

### PointsPopUp

Signature: `Component<{ readonly pointsEarned: number; readonly cheerWords: string | null; readonly clearBonus?: number; readonly textCellShare: number; readonly riseCells: number }>` (Svelte component `PointsPopUp.svelte`)
Serves: SYS-16, SYS-24, SYS-46
Uses: `pop-up-timing`
Does: Shows `+points` over a board cell, an optional clear bonus, and the cheer words beside them, floating up and fading without changing the game.
Edge cases:

- Cheer words present -> shown larger than the points and kept for about two seconds
- No cheer words -> only the points are shown
- Clear bonus above 0 -> shown beside the points, such as `Clear bonus +600`
- Clear bonus 0 or omitted -> no clear-bonus text, so the Number and Block Games keep their current points pop-up
- Reduced motion -> points, clear bonus, and words fade in and out in place instead of rising
- Hidden from assistive technology -> `aria-hidden` so the same result is not announced twice

Errors:

- None

### GameOverPanel

Signature: `Component<{ readonly reason: string; readonly finalResult: string; readonly newGamePath: string; readonly dashboardPath: string; readonly newGameLabel?: string }>` (Svelte component `GameOverPanel.svelte`)
Serves: SYS-15, SYS-16
Uses: None
Does: Shows the game over heading, why the game ended, the final score and stage, and links to a new game and the dashboard.
Edge cases:

- Any finished game -> both links work and the panel is polite for assistive technology
- `newGameLabel` omitted -> the link reads `New Game`

Errors:

- None

### StatusBar

Signature: `Component<{ readonly fields: readonly DetailField[] }>` (Svelte component `StatusBar.svelte`)
Serves: SYS-15
Uses: None
Does: Shows each labelled value, such as score, stage, and difficulty, side by side during play.
Edge cases:

- Several fields -> laid out in one row sized to the field count
- Empty list -> renders an empty status bar

Errors:

- None

### createTimedValue and createTimedList

Signature: `createTimedValue<Value>(showMs: number): { readonly current: Value | null; show(value: Value): void; dispose(): void }` and `createTimedList<Item extends { readonly id: number }>(showMs: number): { readonly items: readonly Item[]; add(build: (id: number) => Item): void; dispose(): void }`
Serves: SYS-16, SYS-24
Uses: None
Does: Shows one value or a list of effects for a fixed time, replaces an older value when a newer one arrives, and clears every timer on dispose.
Edge cases:

- New value before the old timer ends -> the new value replaces it and the timer restarts
- Several effects added -> each stays for its own time and leaves without removing the others
- `dispose` called as the screen closes -> no timer changes state afterwards

Errors:

- None

### OutdatedPlayLinkPage

Signature: `Component<{ readonly game: BrowserGame }>` (Svelte component `OutdatedPlayLinkPage.svelte`)
Serves: SYS-7, SYS-25
Uses: None
Does: Shows that a slot-only link cannot name its game, opens nothing, and offers the game's save slots and the dashboard.
Edge cases:

- Any slot-only play path -> no API request and no game open

Errors:

- None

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
Serves: SYS-2, SYS-3, SYS-26, SYS-36
Uses: CON-1 (`listPlayerIds`, `createPlayer`), CON-4 (`createPlayerRequestSchema`, `createPlayerResponseSchema`, `playerListResponseSchema`)
Does: Loads and displays existing player IDs as selectable buttons with no password field, and submits a typed new player ID without silently trimming whitespace so leading or trailing spaces are refused.
Edge cases:

- No existing players -> shows an empty-list message and the create form
- Existing player button clicked -> calls `onPick(playerId)` immediately without a password
- Valid new name submitted -> creates via `createPlayer` and calls `onPick(createdPlayerId)`

Errors:

- Invalid player ID (empty, leading or trailing space, double space, over 24 characters) or `409 player-exists` -> displays the error in `role="alert"` and keeps the player list unchanged
- Player list fetch fails -> displays the error in `role="alert"` with a `Try again` button

### SaveSlotList

Signature: `Component<{ readonly game: BrowserGame; readonly onPickEmptySlot: (slotNumber: number) => void; readonly onPickSave: (slotNumber: number, saveId: string) => void }>` (Svelte component `SaveSlotList.svelte`)
Serves: SYS-3, SYS-4, SYS-7, SYS-8, SYS-28, SYS-32
Uses: CON-1 (`listSlots`, `deleteSave`), CON-4 (`slotListResponseSchema`)
Does: Loads every slot in slot order, shows an empty slot with a New Game control, a readable save with its player, score, game details, last played time, Continue and Delete controls, and a broken save with its player, last played time, broken marker, and Delete control.
Edge cases:

- Empty slot -> New Game calls `onPickEmptySlot(slotNumber)`
- Readable save -> Continue calls `onPickSave(slotNumber, saveId)`
- Broken save -> shows no summary and no Continue, but Delete uses its save ID
- Delete confirmed -> deletes only that save and reloads the list
- Delete cancelled -> leaves the list unchanged
- Slot list reload -> reflects a save that ended, was deleted, or was replaced

Errors:

- Slot list fetch fails -> shows the error in `role="alert"` with a working `Try again` button
- Delete fails (including `save-gone`) -> shows the error in `role="alert"` and reloads the list

### NewGameSetup

Signature: `Component<{ readonly game: SavedBrowserGame; readonly slotNumber: number; readonly onStarted: (saveId: string) => void; readonly onCancel: () => void }>` (Svelte component `NewGameSetup.svelte`)
Serves: SYS-3, SYS-28
Uses: CON-1 (`startGame`), CON-4 (start schemas), CON-2, CON-3, or CON-14 (game options form)
Does: Collects a player ID and the game's options for one empty slot, starts the game, and calls `onStarted` with the new save ID.
Edge cases:

- Player picked -> moves to the game's options step and downloads the options form lazily
- Starting -> shows progress and hides the back and player controls
- Start succeeds -> calls `onStarted(saveId)`
- Slot filled meanwhile -> shows the server message and returns to the options step without replacing the other save
- Pick another player -> returns to the player step
- Back to save slots -> calls `onCancel`

Errors:

- Options form load fails -> shows the error in `role="alert"` with a `Try again` button
- Start fails -> shows the error in `role="alert"` and keeps the chosen player and options step

### GameLeaderboard

Signature: `Component<{ readonly game: BrowserGame }>` (Svelte component `GameLeaderboard.svelte`)
Serves: SYS-9, SYS-30
Uses: CON-1 (`listPlayerIds`, `listHighScores`, `listPersonalBests`)
Does: Shows the game's top readable results with a category filter when the game has more than one category, and a player picker that shows that player's personal bests.
Edge cases:

- More than one category -> shows All plus each category label; selecting one reloads the table
- One category -> shows no category filter and always uses that category
- No player picked -> shows only the leaderboard
- Player picked -> shows personal bests for that player

Errors:

- Player list fetch fails -> shows the error in `role="alert"` while the leaderboard keeps working

### TopResultsTable

Signature: `Component<{ readonly game: BrowserGame; readonly category: string | null }>` (Svelte component `TopResultsTable.svelte`)
Serves: SYS-9, SYS-30
Uses: CON-1 (`listHighScores`), CON-4 (`highScoresResponseSchema`)
Does: Loads ranked readable results for the selected category and renders rank, player, score, formatted details, and finish date.
Edge cases:

- `category` is `null` -> shows every category
- No results -> shows the empty message
- Completed game rows -> one player ID per row from the result's singular `playerId`

Errors:

- High score fetch fails -> shows the error in `role="alert"`

### PersonalBestsList

Signature: `Component<{ readonly game: BrowserGame; readonly playerId: string }>` (Svelte component `PersonalBestsList.svelte`)
Serves: SYS-9, SYS-30
Uses: CON-1 (`listPersonalBests`), CON-4 (`personalBestsResponseSchema`)
Does: Loads and renders one player's best readable result in each category with the category label, score, details, and finish date.
Edge cases:

- No finished games -> shows the empty message
- Several categories -> renders each result in the server's category order

Errors:

- Personal best fetch fails -> shows the error in `role="alert"`

### SaveStatusBanner

Signature: `Component<{ readonly status: SaveStatus; readonly gameId: string; readonly onReload: () => void }>` (Svelte component `SaveStatusBanner.svelte`)
Serves: SYS-5, SYS-6, SYS-7
Uses: None
Does: Shows no banner while saved or saving, a retry banner with the failed message and the keep-open advice, an opened-elsewhere notice with `Continue here` and `Dashboard`, a save-gone notice with `Save Slots` and `Dashboard`, and an out-of-sync notice with `Reload game` and `Dashboard`.
Edge cases:

- `saved` or `saving` -> renders nothing
- `opened-elsewhere` -> `Continue here` calls `onReload` and takes the lock back
- `save-gone` -> offers no reload control
- `out-of-sync` -> `Reload game` calls `onReload`

Errors:

- None -> the banner only presents a status it was given

### SaveGoneNotice

Signature: `Component<{ readonly gameId: string; readonly message: string }>` (Svelte component `SaveGoneNotice.svelte`)
Serves: SYS-7, SYS-25
Uses: None
Does: Shows the supplied explanation with `Save Slots` and `Dashboard` links and no reload control.
Edge cases:

- Save ended, was deleted, or was replaced -> both links work and no game is opened

Errors:

- None

### Route and PageRoute

Fields:

- `Route`: `{ page: 'dashboard' } | { page: 'game'; gameId: string } | { page: 'play'; gameId: string; slotNumber: number; saveId: string } | { page: 'outdated-play-link'; gameId: string } | { page: 'not-found' }`
- `PageRoute`: `Exclude<Route, { page: 'not-found' } | { page: 'outdated-play-link' }>`

### ApiRequest

Fields:

- `method`: `'GET' | 'POST' | 'DELETE'` - HTTP method
- `path`: `string` - same-origin request path
- `body`: `unknown` - optional JSON request body
- `requestSchema`: `TSchema | undefined` - optional API Contract schema checked before sending `body`
- `deviceId`: `string | undefined` - optional `x-device-id` header value checked against `deviceIdSchema`

### ApiError and NetworkError

Fields:

- `ApiError`: `name 'ApiError'`, `status`, `errorCode`, `message`, and `reason: string | null`
- `NetworkError`: `name 'NetworkError'` and a readable connection message

### SendMove, SaveStatusListener, and SaveMoveOptions

Fields:

- `SendMove`: `(move: unknown, moveNumber: number) => Promise<unknown>` - bound by `PlayPage` to the opened save's address before it is passed to `MoveSync`
- `SaveStatusListener`: `(status: SaveStatus) => void` - receives every status change from `MoveSync`
- `SaveMoveOptions`: `endsGame?: boolean` - true when the queued move ends the game and the server frees the save slot with it

### SaveStatus

Fields:

- `{ kind: 'saved' }` - every move reached the server
- `{ kind: 'saving' }` - a move is being sent
- `{ kind: 'retrying'; message: string }` - a retryable failure is being retried
- `{ kind: 'opened-elsewhere' }` - another device took the save lock
- `{ kind: 'save-gone' }` - the slot no longer holds this save
- `{ kind: 'out-of-sync'; message: string }` - the server refused the last move

### BrowserGame, SavedBrowserGame, CategoryOption, and DetailField

Fields:

- `BrowserGame`: `SavedBrowserGame`
- `SavedBrowserGame`: `id`, `name`, `description`, `categories: readonly CategoryOption[]`, `describeDetails(details: SummaryDetails, category: string): readonly DetailField[]`, `loadNewGameOptionsForm(): Promise<Component<NewGameOptionsFormProps>>`, and `loadPlayScreen(): Promise<Component<PlayScreenProps>>`
- `CategoryOption`: `id` and display `label`
- `DetailField`: display `label` and formatted `value`

### NewGameOptionsFormProps and PlayScreenProps

Fields:

- `NewGameOptionsFormProps`: `onSubmit: (options: unknown) => void` - hands the game-specific options to `NewGameSetup`
- `PlayScreenProps`: `storedState: unknown`, `saveMove: (move: unknown, options?: SaveMoveOptions) => void`, `newGamePath: string`, and `dashboardPath: string`

### SaveAddress and StartGameRequest

Fields:

- `SaveAddress`: `gameId`, `slotNumber`, and `saveId`
- `StartGameRequest`: `gameId`, `slotNumber`, `playerId`, and game-specific `options`

## OWNED DATA

### Device identity

```ts
// localStorage key: 'game-dashboard.device-id'
// Value: 32 lowercase hexadecimal characters (/^[0-9a-f]{32}$/), matching deviceIdSchema
```

Holds the browser's persistent random device identity sent in `x-device-id` headers (`SYS-26`).

### Device mute choice

```ts
// localStorage key: 'game-dashboard.sound-muted'
// Value: 'true' while sound is off and 'false' while sound is on
```

Holds the device-only mute choice read by the shared player and written by `SoundToggle` (`SYS-16`, `SYS-23`). A missing value means sound is on.

### Sound clip credits

```md
| File | Source | Author | Licence | Change |
| --- | --- | --- | --- | --- |
```

Holds one row per recorded clip with its source URL, author, licence, and a note of what changed. The document names Wikimedia Commons either in words or through at least one `commons.wikimedia.org` source URL. The MIT licence for the rest of the repository stays separate (`SYS-39`).

### Page and selection state

```ts
interface AppNavigationState {
  path: string;
  route: Route;
  game: BrowserGame | null;
}

interface GamePageState {
  setupSlotNumber: number | null;
}

interface SaveSlotListState {
  slotsRequest: Promise<readonly SlotListing[]>;
  deleteError: string | null;
}

interface NewGameSetupState {
  step: { kind: 'player' } | { kind: 'options'; playerId: string } | { kind: 'starting'; playerId: string };
  startError: string | null;
}

interface GameLeaderboardState {
  selectedCategory: string | null;
  selectedPlayerId: string | null;
}

interface PlayPageState {
  saveStatus: SaveStatus;
  currentSync: MoveSync | null;
  openRequestSequence: number;
}
```

Holds the active URL route resolved by `App.svelte`, the empty slot being set up, slot and form loading state, leaderboard filters, the open game's save status, and the sequence number of its latest open request (`SYS-1`, `SYS-3`, `SYS-4`, `SYS-9`, `SYS-25`). In `GameLeaderboardState`, a null category means All and a null player means no player is picked yet.

### Number Game play state

```ts
interface NumberGamePlayState {
  gameState: GameState;
  selectedIndex: CellIndex | null;
  hintPair: CellPair | null;
  rejectedPair: CellPair | null;
  feedback: { readonly text: string; readonly tone: 'info' | 'error' } | null;
  matchEffects: readonly MatchEffect[];
  reducedMotion: boolean;
}
```

Holds the browser copy of the open Number Game, including its remaining Reshuffle use, the player's selection and hint, the refused pair and message that are shown briefly, the match effects still on screen, and the device motion preference used for the static highlight (`SYS-10`, `SYS-11`, `SYS-12`, `SYS-13`, `SYS-14`, `SYS-15`, `SYS-16`, `SYS-24`, `SYS-29`, `SYS-41`).

### Block Game play state

```ts
interface SlotSelection {
  slotIndex: number;
  shapeId: ShapeId;
}

interface ActiveDrag {
  slotIndex: number;
  shapeId: ShapeId;
  pointerId: number;
  grabOffset: ScreenPoint;
  cellPitchPx: number;
  shapeTopLeft: ScreenPoint;
  target: DropTarget | null;
  pointerStart: ScreenPoint;
}

interface BlockGamePlayState {
  gameState: GameState;
  selectedSlot: SlotSelection | null;
  focusedCell: BoardPosition | null;
  pendingDrag: ActiveDrag | null;
  drag: ActiveDrag | null;
  returnedSlotIndex: number | null;
  feedback: string | null;
  clearEffects: readonly ClearEffect[];
  reducedMotion: boolean;
}
```

Holds the browser copy of the open Block Game, the selected shape slot and focused destination cell, the press that may still become a drag, the shape being dragged, the slot that just refused a placement, the refusal message, the clear effects still on screen, and the device motion preference used for the static highlight (`SYS-17`, `SYS-18`, `SYS-20`, `SYS-21`, `SYS-22`, `SYS-24`, `SYS-29`).

### Colour Game play state

```ts
interface ColourGamePlayState {
  gameState: GameState;
  selectedGroup: readonly CellIndex[];
  refusedIndex: CellIndex | null;
  feedback: { readonly text: string; readonly tone: 'info' | 'error' } | null;
  popEffects: readonly PopEffect[];
  reducedMotion: boolean;
}
```

Holds the browser copy of the opened Colour Game, the group highlighted by the first selection, the tile that just refused a selection, the preview or refusal message still on screen, the pop effects still on screen, and the device motion preference used for the static highlight (`SYS-4`, `SYS-24`, `SYS-29`, `SYS-42`, `SYS-43`, `SYS-44`, `SYS-45`, `SYS-46`).

### Reduced motion preference

```ts
interface ReducedMotionPreference {
  readonly reduced: boolean;
}
```

Holds the device setting read from `prefers-reduced-motion: reduce`, kept current while a play screen is open (`SYS-24`).

### Pending move queue

```ts
interface MoveQueue {
  pendingMoves: { readonly move: unknown; readonly endsGame: boolean }[];
  nextMoveNumber: number;
  failedAttempts: number;
  retryTimer: ReturnType<typeof setTimeout> | null;
  status: SaveStatus;
}
```

Holds the moves the browser has already applied but the server has not yet answered, whether each move ends the game, their shared move number, the retry attempt, and the current save status (`SYS-5`, `SYS-6`, `SYS-29`).

### Browser game registry

```ts
// BrowserGameRegistry<BrowserGame>
Map<string, BrowserGame>
```

Holds the registered browser games (`number-game`, `block-game`, and `colour-game`) with display names, descriptions, category labels, detail formatters, and lazy loaders (`SYS-1`, `SYS-3`, `SYS-9`, `SYS-25`, `SYS-42`).

### Browser working copy of the open game

```ts
// Inside each game's play screen
interface OpenGameDisplayState {
  state: unknown;
  pendingSelection: unknown;
}
```

Holds the game state parsed from the opened save and the player's transient selection so the screen updates before the server answers (`SYS-4`, `SYS-5`, `SYS-29`).

## UNIT TESTS

- routing/routes: parses `/`, `/games/:gameId`, and compatibility paths `/new`, `/load`, and `/high-scores`, and round-trips `routePath`
- routing/routes: parses a play path with a valid slot and lowercase UUID save ID, maps a slot-only path to `outdated-play-link`, and maps an invalid slot, uppercase save ID, unknown path, or broken encoding to `not-found`
- routing/router: intercepts plain same-origin link clicks, ignores modified or external links, responds to `popstate`, updates history via `navigate`, and cleans up global listeners on stop
- api/device-id: generates and persists a valid 32-hex device ID matching `deviceIdSchema` and replaces an invalid stored ID
- api/device-id: propagates storage errors without swallowing them when reading or writing fails
- api/api-request: sends JSON bodies and validated `x-device-id` headers, validates responses, formats errors via `describeError`, and rejects invalid outgoing request bodies or device IDs before calling `fetch`
- api/api-request: maps error JSON bodies to `ApiError` (with optional `reason`), non-JSON error responses to `unexpected-error`, malformed success bodies to a contract error, and fetch failures to `NetworkError`
- api/api-request: sends a delete without a success body and rejects a failed delete with `ApiError`
- api/game-server-api: lists and creates player IDs, rejects invalid player IDs locally before `fetch`, and propagates `409 player-exists` as `ApiError`
- api/game-server-api: lists slots, starts a game with this device identity, opens a save, deletes a save, and sends a numbered move to the right paths with the right schemas
- api/game-server-api: requests high scores with and without a category and requests personal bests for an encoded player ID
- saving/move-sync: sends queued moves in order, keeps the same move number across a retry, and reports `saving` then `saved`
- saving/move-sync: retries a network or server failure after 1, 2, 5, and then 10 seconds, repeating 10 seconds until it succeeds, and clears the retry status on success
- saving/move-sync: stops on `opened-elsewhere`, `save-gone`, and other API refusals, reports the matching status, and drops queued moves after `stop`
- saving/move-sync: `finishPendingMoves` sends queued moves once without retrying and `hasUnsavedMoves` reflects the queue
- games/browser-game-registry: lists registered games in order, finds games by ID, returns `null` for unknown IDs, and throws on duplicate IDs
- games/create-browser-game-registry: registers `number-game`, `block-game`, and `colour-game` with their names, descriptions, categories, and detail formatters
- colour-game-module: names the Colour Game with Easy, Normal, and Hard categories, formats `tilesLeft` and the difficulty label, and loads the options form and play screen
- describe-colour-game-details: returns Tiles left and the difficulty label from a Colour Game summary and rejects a category that is not a Colour Game difficulty
- App.svelte: renders the persistent `Game Dashboard` header link, routes between dashboard, the three game pages (including compatibility URLs), play pages, outdated play links, and not-found page for unknown paths, save IDs, or game IDs, with no sign-in UI
- App.svelte: catches a child render error in the error boundary, shows the error in `role="alert"` via `describeError`, and offers `Try again` and `Dashboard` links
- pages/DashboardPage.svelte: renders all three registered games with their names, descriptions, and links to `/games/number-game`, `/games/block-game`, and `/games/colour-game`
- pages/GamePage.svelte: renders the game title, description, leaderboard, and slot list, replaces them with `NewGameSetup` when an empty slot is picked, and restores them on cancel
- pages/GamePage.svelte: navigates to the play path when a readable save is continued or a new game starts, and keeps the setup open with the server message when a slot is already in use
- pages/GamePage.svelte: starts a Colour Game in an empty slot after a player and a difficulty are chosen and navigates to its play path
- pages/PlayPage.svelte: opens the named save and play screen, passes accepted moves to the save queue, and shows the game name, slot, player, and save status
- pages/PlayPage.svelte: shows the game over notice for a missing save, the retry load message for an unreachable server, and the matching notice for each stopped save status
- pages/OutdatedPlayLinkPage.svelte: explains that the slot-only link opens no game and offers the save slots and dashboard
- pages/NotFoundPage.svelte: renders the not-found heading and a link back to `/`
- components/PlayerPicker.svelte: lists existing players for selection without passwords, creates a valid new player, and refuses empty, leading-space, double-space, over-24-character, or duplicate names while keeping the player list unchanged
- components/PlayerPicker.svelte: shows the empty-list message when no players exist and shows an error alert with a working `Try again` button when loading players fails
- components/SaveSlotList.svelte: lists configured slots in order, shows an empty slot with New Game, and shows a readable save with player, score, details, last played time, Continue, and Delete
- components/SaveSlotList.svelte: shows a readable Colour Game slot with player, score, tiles left, the difficulty label, and last played time by passing the summary category to the detail formatter
- components/format-game-result: passes each result category to the game detail formatter
- components/SaveSlotList.svelte: shows a broken save with its player, last played time, Delete, and no summary or Continue, and deletes only that save after confirmation
- components/SaveSlotList.svelte: shows a load error with a working `Try again` button and a delete error in `role="alert"` while reloading the list
- components/NewGameSetup.svelte: collects a player and the game's options for the empty slot and calls `onStarted` with the new save ID
- components/NewGameSetup.svelte: shows a slot-in-use or other start error and returns to the options step without replacing the other save, and returns to the player step or slot list on request
- components/NewGameSetup.svelte: loads the game options lazily and shows a load error in `role="alert"` with a working `Try again` button when the options form fails
- components/GameLeaderboard.svelte: shows All and each category when the game has several categories, shows no filter for a single category, and loads personal bests after a player is picked
- components/GameLeaderboard.svelte: shows a player-list fetch error in `role="alert"` while the leaderboard keeps working
- components/TopResultsTable.svelte: renders ranked results best first with one player ID per row, the formatted details and date, and the empty message
- components/TopResultsTable.svelte: shows an error in `role="alert"` when high scores cannot be loaded
- components/PersonalBestsList.svelte: renders the best result per category in category order with labels, details, and date, and shows the empty message for a player with no finished games
- components/PersonalBestsList.svelte: shows an error in `role="alert"` when personal bests cannot be loaded
- components/SaveStatusBanner.svelte: renders nothing while saved or saving and shows the exact retry, opened-elsewhere, save-gone, and out-of-sync notices with their actions
- components/SaveGoneNotice.svelte: shows the supplied message with working Save Slots and Dashboard links and no reload control
- reduced-motion-preference: starts from the device preference, follows a change while the screen is open, and removes its listener on dispose
- NumberGameMatchEffect.svelte: shows a static highlight on both cleared cells under reduced motion and still shows the points and cheer words, while normal motion shows the bursts
- NumberGamePlayScreen.svelte: passes the current device reduced-motion preference to the cleared-pair highlight
- tap-cell: selects a number, deselects the same number, ignores an empty cell, matches a pair, and refuses a bad pair with its reason without changing the state
- number-game-sounds: maps every Number Game event, including Reshuffle, to a sound and lists every sound for preloading
- audio/sound-player: preloads clips, plays tones, clips, one-of, and layered sounds, returns the spoken cheer words, starts no sound while muted, and reports a failed clip load, a one-of with no option at the chosen index, and `oneOfSound([])`
- audio/bell-tones: builds a bell with a main tone and a quieter overtone that fades sooner
- audio/sound-player: builds a tone, a clip, a spoken clip, a one-of pool, and a layered sound and rejects an empty one-of pool
- NumberGameBoard.svelte: renders numbered buttons with row and column names, empty cells without controls, selected, hinted, and refused markers, draws a match effect over the positions taken before the match, and disables cells at game over
- NumberGameActionBar.svelte: shows Reshuffle with 1 left and the `(once per round)` note, calls `onReshuffle`, and disables it with 0 left once spent
- NumberGameActionBar.svelte: shows Add Numbers uses and disables it at zero, shows `(resets each stage)` under Add Numbers and under Hint on Easy and Normal, hides Hint and its note on Hard, and disables Hint while shown or at zero
- StatusBar.svelte: shows each labelled value in order during play
- PointsPopUp.svelte: shows the points, shows the cheer words when present, fades in place under reduced motion, and hides both from assistive technology
- GameOverPanel.svelte: shows the reason, the final result, and working new-game and dashboard links
- games/timed-state: shows a value for its time, replaces it with a newer value and restarts the timer, removes each list item on its own timer, and clears every timer on dispose
- NumberGamePlayScreen.svelte: selects and deselects a number, clears a pair with points and cheer words, refuses a wrong pair with its message and no saved move, and sends the accepted match
- NumberGamePlayScreen.svelte: Add Numbers places digits and sends the move, Reshuffle rearranges the board and sends `{ type: 'reshuffle' }`, a hint highlights a pair, spends one hint, and sends the hint move, a stage clear shows its message, and game over shows the final score and stage
- NumberGamePlayScreen.svelte: Reshuffle shows its feedback and plays its sound, a spent Reshuffle sends nothing and leaves the board unchanged, and a muted Reshuffle shows its feedback with no cheer words
- NumberGamePlayScreen.svelte: shows the remaining-action message for a stuck board and only ends the game when no pair remains and both Add Numbers and Reshuffle are spent, with the game over panel naming both
- remaining-action-suggestion: names Add Numbers and Reshuffle when both remain, Add Numbers when only it remains, and Reshuffle when only it remains, and returns null while a pair exists or the game is over
- NumberGamePlayScreen.svelte: plays the matching sound for every event and plays the game-over sound alone when a move ends the game
- NumberGamePlayScreen.svelte: shows no cheer words while sound is muted
- games/block-game/block-game-selection: selects a filled slot, switches to another filled slot, deselects the same slot, and refuses an empty or out-of-range slot without changing the game state
- games/block-game/block-game-selection: builds a destination preview that lists the covered cells and the lines to clear, marks a blocked or off-board destination as not fitting, and describes the cell and its placement move
- games/block-game/drop-target: snaps a dragged shape to the nearest cell, pulls it back from an edge, lifts a touch drag above the finger, and gives no target off the board
- games/block-game/placement-preview: shows the covered and clearing cells for a fitting drop, marks an occupied drop as not fitting, and throws for a drop target that sticks out of the board
- games/block-game/describe-shape: describes a shape's block count and size for an accessible name
- games/block-game/block-game-sounds: maps each Block Game event to a sound, rings more bells for more lines or a streak, and lists every sound to preload
- games/block-game/BlockGameSlots.svelte: renders each occupied slot as a pressed-aware button with its slot number and shape description, marks the selected and returned slot, keeps an empty slot activatable with its refusal, marks a shape that fits nowhere, and selects by mouse or touch press and release and by Enter or Space
- games/block-game/BlockGameSlots.svelte: disables every slot at game over so no drag or selection starts
- games/block-game/BlockGameSlots.svelte: shakes the returned slot under normal motion and gives it a static error border under reduced motion
- games/block-game/BlockGameBoard.svelte: turns the cells into row-and-column destination buttons while a slot is selected, marks fitting, blocked, and clearing previews, and stays a labelled image with no cell controls while no slot is selected or a shape is dragged
- games/block-game/BlockGameShape.svelte: draws only the shape's own blocks at its fixed colour
- games/block-game/BlockGameClearEffect.svelte: shows a static highlight on every cleared cell under reduced motion and the flash under normal motion, while keeping the points and cheer words
- games/block-game/BlockGamePlayScreen.svelte: selects a slot and a destination cell, moves focus to the first destination cell after a keyboard slot selection, previews the focused cell, places the shape, saves the placement move, and shows the next hand after the third placement
- games/block-game/BlockGamePlayScreen.svelte: refuses an activated empty slot with its message and marks that slot, and ignores slot activation after game over
- games/block-game/BlockGamePlayScreen.svelte: refuses a destination where the shape does not fit with its message and sound while keeping the shape selected, and deselects or switches the slot on request
- games/block-game/BlockGamePlayScreen.svelte: still places a shape by drag with its landing and line-clear preview, and cancels a drag without changing the state
- games/block-game/BlockGamePlayScreen.svelte: plays the picked-up, placement, line-clear, refusal, and game-over sounds, with the game-over sound alone when a placement ends the game
- games/block-game/BlockGamePlayScreen.svelte: shows the score, streak, and lines, clears lines with points and cheer words, and shows the game over panel with the final result
- games/block-game/BlockGamePlayScreen.svelte: passes the device reduced-motion preference to cleared cells
- ColourGameBoard.svelte: draws 100 buttons in a 10 by 10 grid with grid lines, filled tiles showing their colour symbol and colour-name tooltip on hover or focus, and empty cells named for their row and column
- ColourGameBoard.svelte: gives each filled tile an accessible name naming its colour, symbol, row, and column, such as `Red filled circle, row 3 column 2`, and reports a cell index from a pointer, Enter, or Space activation
- ColourGameBoard.svelte: highlights every tile in the selected group, shows `+points` above a popped group, keeps the popped tiles highlighted under reduced motion, shakes or marks a refused tile, and disables every cell at game over
- ColourGameLegend.svelte: lists exactly the colours in play with their symbols and names for Easy, Normal, and Hard
- colour-game-selection: a first selection of a tile in a group of 2 or more highlights the whole side-connected group and previews its tile count and points without a move
- colour-game-selection: a second selection of any tile in the highlighted group returns a pop move at the selected index
- colour-game-selection: selecting another valid group moves the highlight, an empty cell clears the preview, an isolated or diagonal-only tile is refused, and an out-of-range index throws
- colour-game-sounds: maps a valid selection, a pop, and a refused selection to their sounds and preloads every clip, and a pop of 2 to 4 tiles yields no cheer words
- ColourGamePlayScreen.svelte: reads a saved state and shows its score, tiles left, difficulty, board, and legend without changing or saving it
- ColourGamePlayScreen.svelte: a first selection highlights and previews without saving, and a second selection pops the group, updates the board, score, and tiles left, saves `{ type: 'pop', index }`, and plays the selection and pop sounds
- ColourGamePlayScreen.svelte: selecting another group moves the highlight, while an isolated or diagonal-only tile or an empty cell clears the preview, plays the wrong-match sound on a refusal, and saves nothing
- ColourGamePlayScreen.svelte: after a pop the remaining tiles fall and fully empty columns close, and a game-ending pop adds the clear bonus, saves with `endsGame: true`, and shows the final score with the tiles left or board cleared
- ColourGamePlayScreen.svelte: a Colour Game left in progress stays in its slot and reopens with the same board, score, tiles left, and difficulty
- ColourGamePlayScreen.svelte: under reduced motion the popped tiles keep a static highlight and the points stay visible, and the board fits phone and laptop viewports without sideways scrolling
- games/block-game/BlockGameOptionsForm.svelte: submits an empty options object and shows no game options
- ColourGameOptionsForm.svelte: offers Easy, Normal, and Hard with 3, 4, and 5 colours, chooses Normal first, and submits the chosen difficulty
- ColourGameOptionsForm.svelte: shows the colours of the chosen preset by name and submits that preset
- components/SoundToggle.svelte: shows `Sound on. Mute sound` as its visible text and accessible name with `aria-pressed="false"` while sound is on
- components/SoundToggle.svelte: shows `Sound off. Unmute sound` as its visible text and accessible name with `aria-pressed="true"` after muting
- components/SoundToggle.svelte: mutes and unmutes the shared player and writes each choice to the device storage
- components/SoundToggle.svelte: starts from the stored choice so a reload keeps sound off
- App.svelte: shows the one header mute control on the dashboard, game, play, outdated play link, and not-found pages
- audio/sound-player: a player on separate storage stays sound on when another device is muted
- audio/sound-player: a muted player starts no tone or clip and returns no words, then plays them again after `setMuted(false)`
- NumberGamePlayScreen.svelte: a muted pair clear still shows its points and no cheer words, and the next clear after unmuting shows the cheer words again
- BlockGamePlayScreen.svelte: a muted line clear still shows its points and no cheer words, and the next clear after unmuting shows the cheer words again
- audio/clip-credits: accepts a credits table that names Wikimedia Commons in words or through a `commons.wikimedia.org` source URL and gives every clip a source, author, licence, and change
- audio/clip-credits: reports a clip with no row and a row with a blank source, author, licence, or change
- audio/clip-credits: reports a document that names Wikimedia Commons neither in words nor through a source URL and returns a problem instead of throwing for a malformed table
- audio/clip-credits: the shipped `CREDITS.md` credits every recorded clip file in `audio/clips` and names Wikimedia Commons in words or through a `commons.wikimedia.org` source URL
- audio/clip-credits: removing one clip's row from the shipped document produces a problem naming that clip
- start-browser-app: mounts the app into `#app` and throws a clear error when the element is missing
- start-browser-app: the production build emits `apps/web/dist/index.html`, a hashed entry script and stylesheet, and the sound clips as separate files
- tap-wobble: treats a move of at most `TAP_WOBBLE_PX` as a tap, a move just beyond it on one or both axes as a drag, and an exact-threshold move as a tap
- BlockGameSlots.svelte: selects a slot once on a wobbly press and release even when a click follows the release, and selects nothing when a press that moved beyond the wobble releases or sends its click
- BlockGameSlots.svelte: gives each slot one label source, so the button's accessible name comes from the list item's `aria-label` through `aria-labelledby`, and carries no `data-select-handler` attribute
- BlockGamePlayScreen.svelte: releases a dragged shape outside the board without selecting or deselecting its slot and without saving a move
- BlockGamePlayScreen.svelte: passes the placement move that ends the game to `saveMove` with `endsGame: true`
- NumberGamePlayScreen.svelte: passes the move that ends the game to `saveMove` with `endsGame: true`
- move-sync: treats `save-gone` on a retried game-ending move as saved, drops the move, reports `saved`, and leaves the game over panel usable
- move-sync: reports `save-gone` for a game-ending move that receives it on its first attempt and for a move that does not end the game on any attempt
- PlayPage.svelte: ignores an earlier open that finishes after a newer Reload or Try again so its save and save status never replace the newest request
- sound-player: `setMuted(true)` stops every started clip and every scheduled tone, logs a stop failure and still stops the rest, and `setMuted(false)` lets the next sound play without resuming a stopped one
- sound-player: forgets a source that ends on its own so a later mute stops only sounds still playing
- colour-game-sounds: maps a selection, a small pop, a big pop, a game-ending clear bonus, a refusal, and game over to their sounds, preloads every sound, and keeps the small pop free of cheer words
- colour-game-sounds: layers the pop clip under the shared cheer for a big pop, layers bell tones under the shared cheer for a game-ending clear bonus, and uses the shared groan pool alone for a game-ending pop without a clear bonus
- pop-effect: carries the effect's clear bonus and the Chinese cheer words, or null words when no cheer plays
- PointsPopUp.svelte: shows the clear bonus beside the points only when it is above zero, and keeps the points, clear bonus, and cheer words visible under reduced motion
- ColourGameBoard.svelte: passes each pop effect's cheer words and clear bonus to the points pop-up
- ColourGamePlayScreen.svelte: a pop of 5 or more tiles plays the big pop and shows its Chinese words beside the points, while a pop of 2 to 4 plays the pop sound with no words
- ColourGamePlayScreen.svelte: a game-ending clear-bonus pop plays the clear-bonus pop with its words and no groan, and keeps the clear bonus visible
- ColourGamePlayScreen.svelte: a game-ending pop without a clear bonus plays the shared groan alone with no pop sound and no cheer words
- ColourGamePlayScreen.svelte: a muted big pop shows no cheer words while the points stay visible, and the next big pop after unmuting shows its words again
- ColourGamePlayScreen.svelte: under reduced motion a game-ending clear-bonus pop keeps the static highlight, points, clear bonus, and cheer words visible for the same time
- describe-colour-game-details: shows `board cleared` for 0 tiles left and the number otherwise, and rejects a category that is not a Colour Game difficulty
- components/GameLeaderboard.svelte: offers All, Easy, Normal, and Hard for the Colour Game, reloads the table when a preset is picked, and loads a picked player's Colour Game personal bests
- components/TopResultsTable.svelte: renders Colour Game results best first with player, score, tiles left or `board cleared`, difficulty, and date
- components/PersonalBestsList.svelte: renders Sam's best Colour Game result for Easy, Normal, and Hard in that order with the matching details and dates
