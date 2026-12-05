# Tasks

## STATUS

- Current phase: Phase 7 (Implementation)
- Active milestone: M4
- Approvals:
  - Phase 0 (Brief): 2026-12-03
  - Phase 1 (Requirements): 2026-12-03
  - Phase 2 (System design): 2026-12-03
  - Phase 3 (Architecture): 2026-12-03
  - Phase 4 (Milestones): 2026-12-03
  - Phase 5 (Module design, M1): 2026-12-03
  - Phase 6 (Tests, M1): 2026-12-03
  - Phase 7 (Implementation, M1): 2026-12-03
  - Phase 5 (Module design, M2): 2026-12-03
  - Phase 6 (Tests, M2): 2026-12-04
  - Phase 7 (Implementation, M2): 2026-12-04
  - Phase 5 (Module design, M3): 2026-12-05
  - Phase 6 (Tests, M3): 2026-12-05
  - Phase 7 (Implementation, M3): 2026-12-05
  - Phase 5 (Module design, M4): 2026-12-05
  - Phase 6 (Tests, M4): 2026-12-05

## MILESTONES

### M1: Core dashboard skeleton, players, unified game registration, and test harnesses

- Goal: Connect the Web App, Game Server, and API Contract end to end so the dashboard, both game pages, compatibility routes, player identities, configuration, persistence, and the not-found page work, with every automated test level running.
- Delivers: SYS-1 (dashboard, game pages, and navigation; both play pages complete the check in M4), SYS-2, SYS-25 (dashboard, game pages, compatibility routes, and not-found page), SYS-26 (base JSON conventions, device header, and the shared request and error shape), SYS-27, SYS-31, SYS-32 (defaults, port, invalid values, and settings documentation), SYS-33 (data folder creation, writability check, and player persistence), SYS-35, SYS-36 (dashboard and game pages; both play pages complete the check in M4)
- Components: Web App, Game Server, API Contract
- Done when: On phone and laptop viewports the dashboard lists both games with descriptions, each game page opens from the dashboard, the site title returns to the dashboard, the compatibility addresses open the right game page, an unknown game or path shows the not-found page, a player ID is created once and can be picked on another device, the shared JSON request and error shape and the device header rule hold, the server serves the browser app while unknown API paths stay JSON errors, the documented environment defaults hold, invalid values stop startup, the data folder is created, players survive a restart, no sign-in appears, and unit, Svelte component, integration, system, and Playwright acceptance tests all pass.

### M2: Save slots, device lock, broken saves, and resilient single-player high scores

- Goal: Make saved games safe to start, continue, delete, and compare across devices, including broken records, stale links, failed saves, and single-player results.
- Delivers: SYS-3, SYS-4, SYS-5 (save pipeline, retry schedule, and failure notices), SYS-6, SYS-7, SYS-8, SYS-9 (leaderboard and personal-best routes, ordering, readable-result filtering, and single-player result shape), SYS-25 (play links and outdated slot-only links, completing the SYS-25 check), SYS-26 (slot, save, move, and score error codes, completing the SYS-26 check), SYS-28, SYS-29 (baseline move ordering, idempotency, device lock, and game-over recording protocol with one representative move from each game), SYS-30, SYS-32 (slot count applied to both game slot lists, completing the SYS-32 check), SYS-33 (saves and high scores survive a restart, completing the SYS-33 check)
- Components: Web App, Game Server, API Contract, Stored Value Checks, Number Game Rules, Block Game Rules
- Done when: A player starts a game in an empty slot and a second device opens the same save and sees the same stored board, score, and remaining uses; the first device is refused with the opened-elsewhere notice on its next baseline move; a stale play link opens no game and moves no lock; a delete empties only its own slot; a broken save still appears and can be deleted while readable slots stay normal; an unreadable score is omitted before the limit while readable results keep their score order; a repeated baseline move is applied once, an out-of-order move is refused, and a baseline move that ends a game records one result and frees the slot; a failed save shows the retry banner and recovers; the configured slot count changes both game slot lists and saves and high scores survive a restart; and all test levels pass.

### M3: Number Game gameplay, feedback, and reduced-motion highlight

- Goal: Make the Number Game fully playable from a saved game through matches, Add Numbers, hints, stage clears, game over, feedback, and reduced motion.
- Delivers: SYS-5 (Number Game move saving), SYS-9 (Number Game finished result and categories), SYS-10, SYS-11, SYS-12, SYS-13, SYS-14, SYS-15, SYS-16 (sound and visual feedback with sound on), SYS-24 (Number Game reduced-motion highlight and feedback), SYS-29 (Number Game match, Add Numbers, and hint moves)
- Components: Web App, Game Server, Number Game Rules, Seeded Random, Stored Value Checks
- Done when: A Number Game starts from a save slot; pairs clear across rows, columns, diagonals, and reading order; empty rows disappear and score correctly; Add Numbers places the right digits and uses the difficulty limits; hints spend only when a pair exists; clearing the board advances the stage with its bonus; a board with no pair and no Add Numbers ends the game with one recorded result, an empty slot, and the result shown in the Number Game leaderboard and personal bests; every Number Game move saves without a save action; every move shows its feedback and sound; a cleared pair keeps a static highlight under reduced motion; and all test levels pass.

### M4: Block Game gameplay, two-selection and keyboard placement, and drag coverage

- Goal: Make the Block Game fully playable by drag or by two selections, with fair hands, line scoring, streaks, game over, feedback, and a reduced-motion result.
- Delivers: SYS-1 (both play pages, completing the SYS-1 check), SYS-5 (Block Game move saving, completing the SYS-5 check), SYS-9 (Block Game finished result and standard category, completing the SYS-9 check), SYS-17, SYS-18, SYS-19, SYS-20, SYS-21, SYS-22, SYS-24 (Block Game reduced-motion slice, completing the SYS-24 check), SYS-29 (Block Game placement moves, completing the SYS-29 check), SYS-36 (both play pages, completing the SYS-36 check)
- Components: Web App, Game Server, Block Game Rules, Seeded Random, Stored Value Checks
- Done when: A Block Game starts from a save slot; hands always hold three placeable shapes with fixed colours and orientations; a shape can be placed by drag and by selecting its slot and a cell using touch, mouse, keyboard, and assistive technology; the landing cells and any lines to clear preview before placement; an impossible placement stays in its slot with clear refusal feedback; blocks, lines, and streaks score correctly; a game ends only when no remaining shape fits, records one result, frees the slot, and shows the result in the Block Game leaderboard and personal bests under the standard category; every Block Game placement saves without a save action; cleared cells stay visible under reduced motion; both play pages load on phone and laptop browsers without sideways scrolling; and all test levels pass.

### M5: Accessible mute control and sound clip credits

- Goal: Make the mute control state both the current sound state and the action, keep the choice on the device, and keep every recorded clip credited.
- Delivers: SYS-16 (muted feedback case, completing the SYS-16 check), SYS-23, SYS-39
- Components: Web App
- Done when: Every page shows a mute control whose visible text and accessible name state the current sound state and the action, its pressed state is exposed, muting stops game sounds and cheer words, a muted pair clear plays no cheer and shows no cheer words, unmuting restores them, the choice survives a reload on the same device and stays off another device, every recorded clip has a source, author, licence, and change note naming Wikimedia Commons, a clip without a credit fails the check, and all test levels pass.

### M6: Release package, container runtime, licence, and secret hygiene

- Goal: Produce a self-hostable release that builds both apps, runs in a container with a persistent data folder and health probe, carries the MIT licence, and contains no tracked secrets.
- Delivers: SYS-34, SYS-37, SYS-38, SYS-40
- Components: Release Package, Game Server, Web App
- Done when: The documented direct-install route builds and starts on Node.js 24; the container route starts from the compose file with one published port, a mounted host data folder, and an unprivileged user; the health probe uses the documented interval, timeout, start period, and failure count; stored data survives a rebuild; the licence file holds the MIT text and the copyright holder; a scan of every tracked file finds no password, secret key, or private credential; and all test levels pass.

## HANDOVER

- Stopped at: M4 Phase 6 (Tests) is approved on 2026-12-05 and committed. STATUS now reads Phase 7 (Implementation) for M4; no M4 implementation work has started.
- Review status: testing-reviewer Round 1 and Round 2 findings were fixed. Round 3 reached the three-round cap with six findings (two brownfield Phase 5 inaccuracies in `MODULES/web-app.md` on `describeShape` and game-over slot hiding, plus four test gaps: touch two-selection coverage, quiet placement sound assertion, `/moves` response wait in `REQ_19_2`, and a non-vacuous score assertion in `REQ_1_4`). All six approved fixes were applied and verified without a fourth review.
- Verification split: build, typecheck, lint, and format check pass. Vitest is 967 total tests: 950 pass and 17 expected-red failures across T-39 two-selection/keyboard placement and T-40 Block Game reduced-motion tests. Playwright is 228 total tests: 218 pass and 10 expected-red failures (REQ_17_2, REQ_17_3, REQ_17_4, and two REQ_20_7_SYS_24 motion cases on both laptop and phone viewports).
- Next step: start a fresh session for M4 Phase 7 (Implementation) covering T-39 through T-43, turning the 17 expected-red Vitest tests and 10 expected-red Playwright tests green without editing any test file, then run full verification and a fresh `implementation-reviewer`.

## TASK LIST

- [x] T-1: Add contract validation and base error and identifier schemas
  - Milestone: M1
  - Component: API Contract
  - Unit tests: contract-check: returns ok with the typed value when a value matches a contract schema; contract-check: returns a failure naming the JSON pointer path for a nested mismatch and `value` for a root or null mismatch; error-body: accepts `{ error, message }` with or without an optional `reason` and rejects missing required fields or wrong types; request-identifiers: accepts valid 8 to 64 character `x-device-id` headers and rejects missing, out-of-range, or invalid-character headers; request-identifiers: accepts lowercase UUID values for `saveIdSchema` and rejects uppercase or non-UUID strings
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-2: Add health and player contract schemas and exports
  - Milestone: M1
  - Component: API Contract
  - Unit tests: health-schemas: accepts `{ status: 'ok' }` and rejects any other status or missing field; player-schemas: accepts valid 1 to 24 character Unicode player IDs with `_`, `.`, `-`, and single internal spaces, and accepts player list and create response shapes; player-schemas: rejects empty, leading-space, trailing-space, double-space, over-24-character, or disallowed-symbol player IDs
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-3: Verify server configuration, data folder setup, and migrations
  - Milestone: M1
  - Component: Game Server
  - Unit tests: config: applies documented defaults when environment variables are unset and parses valid settings including boundary values; config: throws `ConfigError` naming the setting and range for empty values, non-integers, out-of-range `PORT`, or out-of-range `SAVE_SLOTS_PER_GAME`; database/open-database: creates a missing nested data folder and database file, opens an isolated in-memory database with migrations applied, and persists players across close and reopen; database/open-database: throws an error naming the folder and user ID when the data folder is not writable; database/migrations: runs migrations idempotently to the latest version and refuses a database with a newer schema version
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-4: Wire API Contract schemas into server errors, request checks, and game registry
  - Milestone: M1
  - Component: Game Server
  - Unit tests: database/players-store: creates, lists alphabetically, and finds players case-insensitively across ASCII and Unicode letters while rejecting case-folding duplicates; http-error: formats `HttpError` with and without `reason`, maps validation and malformed JSON errors to `400 invalid-request`, and masks unexpected errors as `500 internal-error`; request-schemas: rejects a missing or malformed `x-device-id` header and a non-lowercase-UUID `saveId` with `400 invalid-request`; games/game-registry: registers and retrieves games by ID, rejects duplicate game IDs, and throws `404 unknown-game` for an unknown ID; games/create-game-registry: registers both `number-game` and `block-game` in one unified saved-game registry
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-5: Enforce contract validation on health, player, and web app delivery routes
  - Milestone: M1
  - Component: Game Server
  - Unit tests: routes/health-routes: serves `GET /api/health` with `200 {"status":"ok"}` without authentication; routes/player-routes: lists players, creates valid player IDs with `201`, rejects duplicates in any letter case with `409 player-exists`, and rejects invalid player IDs or malformed JSON with `400 invalid-request`; routes/web-app-routes: serves built static assets and returns `index.html` for non-API `GET` paths; routes/web-app-routes: returns JSON `404 not-found` for `/api`, unknown `/api/...` paths, non-GET requests outside `/api/`, and non-API `GET` requests when no browser build exists while logging a warning and keeping API routes working; app: builds the Fastify instance with error handling, health, player, and web app routes and serves requests with no authentication checks
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-6: Connect browser route parsing and history router
  - Milestone: M1
  - Component: Web App
  - Unit tests: routing/routes: parses `/`, `/games/:gameId`, and compatibility paths `/new`, `/load`, and `/high-scores`, and round-trips `routePath`; routing/routes: maps unknown paths and broken percent-encoding to `not-found`; routing/router: intercepts plain same-origin link clicks, ignores modified or external links, responds to `popstate`, updates history via `navigate`, and cleans up global listeners on stop
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-7: Validate browser requests, device IDs, and player calls against API Contract
  - Milestone: M1
  - Component: Web App
  - Unit tests: api/device-id: generates and persists a valid 32-hex device ID matching `deviceIdSchema` and replaces an invalid stored ID; api/device-id: propagates storage errors without swallowing them when reading or writing fails; api/api-request: sends JSON bodies and validated `x-device-id` headers, validates responses, formats errors via `describeError`, and rejects invalid outgoing request bodies or device IDs before calling `fetch`; api/api-request: maps error JSON bodies to `ApiError` (with optional `reason`), non-JSON error responses to `unexpected-error`, malformed success bodies to a contract error, and fetch failures to `NetworkError`; api/game-server-api: lists player IDs, creates valid player IDs, rejects invalid player IDs locally before `fetch`, and propagates `409 player-exists` as `ApiError`
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-8: Verify browser game registry and dashboard and not-found pages
  - Milestone: M1
  - Component: Web App
  - Unit tests: games/browser-game-registry: lists registered games in order, finds games by ID, returns `null` for unknown IDs, and throws on duplicate IDs; games/create-browser-game-registry: registers both `number-game` and `block-game` with their names and descriptions; pages/DashboardPage.svelte: renders both registered games with their names, descriptions, and links to `/games/number-game` and `/games/block-game`; pages/NotFoundPage.svelte: renders the not-found heading and a link back to `/`
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-9: Verify App shell routing, GamePage player picker flow, and PlayerPicker validation
  - Milestone: M1
  - Component: Web App
  - Unit tests: App.svelte: renders the persistent `Game Dashboard` header link, routes between dashboard, game pages (including compatibility URLs), and not-found page for unknown paths or game IDs, with no sign-in UI; App.svelte: catches a child render error in the error boundary, shows the error in `role="alert"` via `describeError`, and offers `Try again` and `Dashboard` links; pages/GamePage.svelte: renders the game title, description, and `PlayerPicker` entry point, shows the picked player ID, and surfaces player list errors without crashing; components/PlayerPicker.svelte: lists existing players for selection without passwords, creates a valid new player, and refuses empty, leading-space, double-space, over-24-character, or duplicate names while keeping the player list unchanged; components/PlayerPicker.svelte: shows the empty-list message when no players exist and shows an error alert with a working `Try again` button when loading players fails
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-10: Add summary and one-player result contract shapes
  - Milestone: M2
  - Component: API Contract
  - Unit tests: game-summary-schemas: accepts a numeric score with string or number details and rejects a non-numeric score, missing category, or a detail value that is not a string or number; high-score-schemas: accepts a result naming one `playerId` and rejects a result that uses `playerIds` or omits `finishedAt`; high-score-schemas: accepts ranked high score and personal best answer lists and rejects a missing list field; high-score-schemas: accepts a query with no category and no limit, a known category, and a limit from 1 to 100, and rejects a limit below 1, above 100, or not a whole number, and accepts personal best parameters with a valid player ID and rejects an invalid one
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-11: Add slot and move contract shapes
  - Milestone: M2
  - Component: API Contract
  - Unit tests: save-slot-schemas: accepts an empty slot, a readable slot with a summary, and a broken slot marked `broken: true` without a summary; save-slot-schemas: accepts a valid start request with `playerId` and `options`, and a valid opened save with its save ID, slot, player, last played time, move count, and state; save-slot-schemas: rejects a broken slot that also carries a summary, a slot save missing `saveId` or `lastPlayedAt`, a start request missing `playerId` or `options`, and an opened save missing `moveCount` or `saveId`; move-schemas: accepts an applied answer with `gameOver: false` and a game over answer with one result, and rejects a game over answer missing `result`, a false answer carrying `result`, or a request missing `moveNumber`
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-12: Verify save and result storage against M2 shapes
  - Milestone: M2
  - Component: Game Server
  - Unit tests: database/save-slots-store: inserts a save in an empty slot, lists saves in slot order, finds one by game and slot, updates its state, lock, move count, and last played time, and deletes only the named save; database/save-slots-store: refuses a second save in the same slot, reports a vanished save on update or delete, and leaves a newer save untouched when an old save ID is deleted; database/save-slots-store: `lockSave` changes only the device lock and leaves the state, state version, last played time, and move count unchanged; database/high-scores-store: inserts one result with its player rows atomically, lists top results by score with earlier finish first, and returns a player's result only when that player is in the first stored position; database/high-scores-store: rolls back the high score row when a player row cannot be written and refuses a result with no players; games/game-registry: validates new game options and moves against the game schema, upgrades and checks stored states, applies an accepted move once, reports a rule refusal without a stored state, and summarizes a state; games/number-game and games/block-game: declare the expected categories, options schemas, and move schemas for both games
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-13: List broken saves without hiding readable slots
  - Milestone: M2
  - Component: Game Server
  - Unit tests: routes/save-slot-routes: lists every configured slot as empty or readable with the right summary and slot order, and hides a stored save above the configured slot count; routes/save-slot-routes: lists a broken save with its save ID, player, last played time, and `broken: true` while readable slots keep their summaries, and deletes the broken save without touching another slot
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-14: Verify start, open, delete, and persistence routes
  - Milestone: M2
  - Component: Game Server
  - Unit tests: database/open-database: persists saves and high scores across close and reopen; request-schemas: rejects a slot below 1 with `400 invalid-request`; routes/save-slot-routes: starts a game in an empty slot with a fresh save ID and this device as holder, refuses a used slot, unknown player, invalid options, unknown game, slot above the configured count, and a missing device header; routes/save-slot-routes: opens a save and moves only the lock while leaving `lastPlayedAt` unchanged, refuses an empty slot or different save as `save-gone` before any lock change, refuses a missing device header on open, reports a broken save without moving the lock, and deletes only the named save without a device header
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-15: Verify move ordering, device lock, and game over
  - Milestone: M2
  - Component: Game Server
  - Unit tests: routes/move-routes: applies the next move once, answers a repeat without applying it again, refuses any other move number as `move-out-of-order`, and rejects a missing or malformed body as `invalid-request`; routes/move-routes: refuses a move from another device as `opened-elsewhere`, a stale save as `save-gone` before the lock check, a malformed game move as `invalid-move`, a rule refusal as `move-refused`, and a broken state as `broken-save`; routes/move-routes: records exactly one result, names its one player, frees the slot, and returns the game over answer when a move ends the game
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-16: Omit unreadable high scores and name one player per result
  - Milestone: M2
  - Component: Game Server
  - Unit tests: routes/high-score-routes: lists results best first with earlier finish first on a tie and filters by a known category; routes/high-score-routes: omits an unreadable result before applying the limit, keeps readable results in score order, and leaves a newer result out when the limit is already filled by readable ones; routes/high-score-routes: returns a legacy multi-player result with its first stored player as `playerId` and returns each player's best readable result per category in the game's category order; routes/high-score-routes: uses the default limit of 20 when `limit` is omitted and rejects an unknown category as `400 unknown-category`, an unknown player as `404 unknown-player`, and an out-of-range limit as `400 invalid-request`; routes/high-score-routes: omits a stored result with no player rows before applying the limit; games/read-stored-json: upgrades readable summary details, reports broken details with `BrokenStoredValueError`, and reports a broken state with `HttpError(500, 'broken-save')`; app: builds the Fastify instance with error handling, health, player, save slot, move, high score, and web app routes and serves requests with no authentication checks
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-17: Verify M2 browser routes and API calls
  - Milestone: M2
  - Component: Web App
  - Unit tests: routing/routes: parses a play path with a valid slot and lowercase UUID save ID, maps a slot-only path to `outdated-play-link`, and maps an invalid slot, uppercase save ID, unknown path, or broken encoding to `not-found`; api/api-request: sends a delete without a success body and rejects a failed delete with `ApiError`; api/game-server-api: lists slots, starts a game with this device identity, opens a save, deletes a save, and sends a numbered move to the right paths with the right schemas; api/game-server-api: requests high scores with and without a category and requests personal bests for an encoded player ID
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-18: Verify move sync retry and stop behavior
  - Milestone: M2
  - Component: Web App
  - Unit tests: saving/move-sync: sends queued moves in order, keeps the same move number across a retry, and reports `saving` then `saved`; saving/move-sync: retries a network or server failure after 1, 2, 5, and then 10 seconds, repeating 10 seconds until it succeeds, and clears the retry status on success; saving/move-sync: stops on `opened-elsewhere`, `save-gone`, and other API refusals, reports the matching status, and drops queued moves after `stop`; saving/move-sync: `finishPendingMoves` sends queued moves once without retrying and `hasUnsavedMoves` reflects the queue
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-19: Render high score and personal best tables
  - Milestone: M2
  - Component: Web App
  - Unit tests: games/create-browser-game-registry: registers both `number-game` and `block-game` with their names, descriptions, categories, and detail formatters; components/TopResultsTable.svelte: renders ranked results best first with one player ID per row, the formatted details and date, and the empty message; components/TopResultsTable.svelte: shows an error in `role="alert"` when high scores cannot be loaded; components/PersonalBestsList.svelte: renders the best result per category in category order with labels, details, and date, and shows the empty message for a player with no finished games; components/PersonalBestsList.svelte: shows an error in `role="alert"` when personal bests cannot be loaded
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-20: Show save slots on the game page
  - Milestone: M2
  - Component: Web App
  - Unit tests: components/SaveSlotList.svelte: lists configured slots in order, shows an empty slot with New Game, and shows a readable save with player, score, details, last played time, Continue, and Delete; components/SaveSlotList.svelte: shows a broken save with its player, last played time, Delete, and no summary or Continue, and deletes only that save after confirmation; components/SaveSlotList.svelte: shows a load error with a working `Try again` button and a delete error in `role="alert"` while reloading the list
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-21: Show leaderboard filters and the personal best picker
  - Milestone: M2
  - Component: Web App
  - Unit tests: components/GameLeaderboard.svelte: shows All and each category when the game has several categories, shows no filter for a single category, and loads personal bests after a player is picked; components/GameLeaderboard.svelte: shows a player-list fetch error in `role="alert"` while the leaderboard keeps working
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-22: Wire GamePage to the save slots, leaderboard, and new game setup
  - Milestone: M2
  - Component: Web App
  - Unit tests: pages/GamePage.svelte: renders the game title, description, leaderboard, and slot list together and shows the new-game setup for an empty slot; pages/GamePage.svelte: navigates to the play path when a readable save is continued or a new game starts, and keeps the setup open with the server message when a slot is already in use; components/NewGameSetup.svelte: collects a player and the game's options for the empty slot and calls `onStarted` with the new save ID; components/NewGameSetup.svelte: shows a slot-in-use or other start error and returns to the options step without replacing the other save, and returns to the player step or slot list on request; components/NewGameSetup.svelte: loads the game options lazily and shows a load error in `role="alert"` with a working `Try again` button when the options form fails; pages/GamePage.svelte: replaces the M1 page-level player-picker assertions with the M2 leaderboard, slot list, and new-game setup flow while keeping the title, description, and no-sign-in checks
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-23: Verify play page saving and notices
  - Milestone: M2
  - Component: Web App
  - Unit tests: App.svelte: routes to play pages and outdated play links and keeps the header link and not-found page for an unknown game ID or save ID; pages/PlayPage.svelte: opens the named save and play screen, passes accepted moves to the save queue, and shows the game name, slot, player, and save status; pages/PlayPage.svelte: shows the game over notice for a missing save, the retry load message for an unreachable server, and the matching notice for each stopped save status; components/SaveStatusBanner.svelte: renders nothing while saved or saving and shows the exact retry, opened-elsewhere, save-gone, and out-of-sync notices with their actions; components/SaveGoneNotice.svelte: shows the supplied message with working Save Slots and Dashboard links and no reload control; pages/OutdatedPlayLinkPage.svelte: explains that the slot-only link opens no game and offers the save slots and dashboard
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-24: Verify stored value checks with V3 unit tests
  - Milestone: M2
  - Component: Stored Value Checks
  - Unit tests: stored-values: reads a stored object into a field map, preserves insertion order, keeps a field named like a built-in property such as `constructor`, and treats arrays, null, functions, and primitives as not an object; stored-values: finds the first unknown field name and returns null when the object is empty or every field is known; stored-values: accepts a whole number equal to or above the minimum and rejects fractions, negatives, unsafe integers, numeric strings, NaN, Infinity, null, and undefined; stored-values: an upgrade function receives the stored value and returns the next format, and its error propagates to the caller
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-25: Verify Number Game save shape and result summary
  - Milestone: M2
  - Component: Number Game Rules
  - Unit tests: new-game: creates stage 1 with a 10-wide board, the preset's Add Numbers uses and hints, difficulty, score 0, and the generator state for the seed, and the same seed gives the same board; parse-game-state: accepts a valid saved state with digits, empty cells, whole-row length, known difficulty, allowed uses and hints, and a valid random state; parse-game-state: rejects an unknown field, a non-digit cell, a length that is not whole rows of 10, an empty row, bad score or stage, wrong difficulty, too many uses or hints, and an invalid random state; summary: returns score, difficulty as the category, and stage and difficulty details, and parseSummaryDetails accepts exact details while rejecting a bad stage, unknown difficulty, and extra field; stored-format-upgrades: upgrades a version 1 state and result details with width 10, and reports another width or a non-object as broken
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-26: Verify Number Game baseline match and game over
  - Milestone: M2
  - Component: Number Game Rules
  - Unit tests: match: clears a valid pair in a row, column, diagonal, and reading-order edge with line of sight; match: refuses an out-of-range index, same cell, empty cell, non-pair, and blocked path without changing the state, and removes a fully empty row while leaving a partly filled row in place; move: dispatches match, add-numbers, and hint moves to their rules and returns the accepted state or refusal reason; find-pair: returns false while a pair exists, false when no pair exists but Add Numbers remains, and true when neither remains
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-27: Verify Block Game save shape and result summary
  - Milestone: M2
  - Component: Block Game Rules
  - Unit tests: new-game: creates an empty 10 by 10 board, a first hand of three known shapes that can be placed in full, zero score, streak, lines, and shapes placed, and the generator state for the seed, and the same seed gives the same hand; parse-game-state: accepts a valid saved state with 100 cells, a three-shape hand, non-negative counters, a streak no longer than shapes placed, matching empty slots, and a valid random state; parse-game-state: rejects an unknown field, a wrong cell count, a bad colour, a full line, an invalid hand, all-empty slots, mismatched empty slots, bad counters, and an invalid random state; summary: returns score, the `standard` category, and `linesCleared`, and parseSummaryDetails accepts exact details while rejecting an extra field, a negative value, or a non-whole value; shape-catalogue: returns a known shape with its fixed cells, size, colour, and weights and throws `RangeError` for an unknown ID; stored-format-upgrades: exposes empty upgrade lists so format version 1 is current for both saved states and result details
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-28: Verify Block Game baseline placement and game over
  - Milestone: M2
  - Component: Block Game Rules
  - Unit tests: place-shape: places the first shape of a hand, fills only its own cells with its fixed colour, empties its slot, raises the score by one per placed block, and keeps the other two shapes; place-shape: deals a new fair hand once the third shape is placed and refuses a slot index outside 0 to 2, an empty slot, a placement outside the board, a placement on a filled cell, and a placement after game over without changing the state; move: applies a placement move through the placement rule and returns the accepted state or the refusal reason; game-over: returns false while any remaining shape fits and true when every remaining shape fits nowhere, skipping empty slots
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-29: Add the reduced-motion static highlight to Number Game clears
  - Milestone: M3
  - Component: Web App
  - Unit tests: reduced-motion-preference: starts from the device preference, follows a change while the screen is open, and removes its listener on dispose; NumberGameMatchEffect.svelte: shows a static highlight on both cleared cells under reduced motion and still shows the points and cheer words, while normal motion shows the bursts; NumberGamePlayScreen.svelte: passes the current device reduced-motion preference to the cleared-pair highlight
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-30: Add Number Game tap and sound unit tests
  - Milestone: M3
  - Component: Web App
  - Unit tests: tap-cell: selects a number, deselects the same number, ignores an empty cell, matches a pair, and refuses a bad pair with its reason without changing the state; number-game-sounds: maps every Number Game event to a sound and lists every sound for preloading
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-31: Add sound player unit tests
  - Milestone: M3
  - Component: Web App
  - Unit tests: audio/sound-player: preloads clips, plays tones, clips, one-of, and layered sounds, returns the spoken cheer words, starts no sound while muted, and reports a failed clip load, a one-of with no option at the chosen index, and `oneOfSound([])`; audio/bell-tones: builds a bell with a main tone and a quieter overtone that fades sooner; audio/sound-player: builds a tone, a clip, a spoken clip, a one-of pool, and a layered sound and rejects an empty one-of pool
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-32: Add Number Game board, action bar, and feedback component tests
  - Milestone: M3
  - Component: Web App
  - Unit tests: NumberGameBoard.svelte: renders numbered buttons with row and column names, empty cells without controls, selected, hinted, and refused markers, draws a match effect over the positions taken before the match, and disables cells at game over; NumberGameActionBar.svelte: shows Add Numbers uses and disables it at zero, shows unlimited hints on Easy, hides Hint on Hard, and disables Hint while shown or at zero; StatusBar.svelte: shows each labelled value in order during play; PointsPopUp.svelte: shows the points, shows the cheer words when present, fades in place under reduced motion, and hides both from assistive technology; GameOverPanel.svelte: shows the reason, the final result, and working new-game and dashboard links; games/timed-state: shows a value for its time, replaces it with a newer value and restarts the timer, removes each list item on its own timer, and clears every timer on dispose
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-33: Add Number Game match and refusal component tests
  - Milestone: M3
  - Component: Web App
  - Unit tests: NumberGamePlayScreen.svelte: selects and deselects a number, clears a pair with points and cheer words, refuses a wrong pair with its message and no saved move, and sends the accepted match
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-34: Add Number Game action, stage, game over, and sound component tests
  - Milestone: M3
  - Component: Web App
  - Unit tests: NumberGamePlayScreen.svelte: Add Numbers places digits and sends the move, a hint highlights a pair, spends one hint, and sends the hint move, a stage clear shows its message, and game over shows the final score and stage; NumberGamePlayScreen.svelte: shows the Add Numbers suggestion when no pair is left and uses remain; NumberGamePlayScreen.svelte: plays the matching sound for every event and plays the game-over sound alone when a move ends the game; NumberGamePlayScreen.svelte: shows no cheer words while sound is muted
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-35: Add Number Game board, pair, line-of-sight, and scoring unit tests
  - Milestone: M3
  - Component: Number Game Rules
  - Unit tests: board: reads rows and columns from a reading-order index, counts the numbers on the board, lists the digits still present, pads a part row, and removes only fully empty rows; pair: pairs equal digits and digits that add up to 10, lists partners, and finds the pair groups with an odd count; line-of-sight: finds pairs across a row, a column, a diagonal, and the reading-order edge, stops at the board edge, and refuses when another number blocks the path; scoring: awards 10 for a pair, 50 for each removed empty row, and 500 multiplied by the cleared stage for a stage clear
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-36: Add Number Game Add Numbers unit tests
  - Milestone: M3
  - Component: Number Game Rules
  - Unit tests: add-numbers: spends one use, adds the counted number of digits after the last number using only digits still on the board, pads the last row, leaves every pair group even, and is deterministic for the same seed; add-numbers: adds at least 10 digits, adds half the remaining numbers rounded up when that is more, and adds one more digit when an odd pair group needs it; add-numbers: makes the first added digit pair with the last number on the board when the added count is larger than the count of odd pair groups; add-numbers: leaves at least one pair with line of sight after the press on a stuck board, and refuses with `no-uses-left` without changing the board or throws when the board has no numbers
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-37: Add Number Game hint, stage clear, stage board, and stuck unit tests
  - Milestone: M3
  - Component: Number Game Rules
  - Unit tests: hint: returns a visible pair with one hint spent, keeps unlimited hints on Easy, refuses with no hints or no pair without spending a hint; stage-clear: adds 500 times the cleared stage, advances the stage, fills a new clearable board, resets the preset's uses and hints, and throws while numbers remain; stage-board: starts a clearable board with the difficulty's opening pair count and gives the same board and generator state for the same seed; find-pair: returns the first visible pair in reading order, lists every visible pair, and distinguishes stuck from game over
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-38: Add Seeded Random unit tests
  - Milestone: M3
  - Component: Seeded Random
  - Unit tests: seeded-random: turns a safe integer seed into a stable 32-bit state, accepts an in-range state, rejects an out-of-range or fractional state, and rejects a fractional or unsafe seed; seeded-random: draws the same fraction and next state for the same starting state; seeded-random: draws an item from a list with the same result for the same state and rejects an empty list; seeded-random: draws weighted items by weight, rejects a weight below 1 or a fractional weight, and rejects an empty list
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-39: Add two-selection and keyboard placement to the Block Game
  - Milestone: M4
  - Component: Web App
  - Unit tests: games/block-game/block-game-selection: selects, switches, and deselects a filled slot and refuses an empty or out-of-range slot; games/block-game/block-game-selection: previews a destination cell, marks a blocked or off-board destination as not fitting, and describes the cell and its placement move; games/block-game/BlockGameSlots.svelte: renders occupied slots as pressed-aware buttons with slot numbers and shape descriptions, marks the selected and returned slot, keeps an empty slot activatable with its refusal, marks a shape that fits nowhere, selects by mouse or touch press and release, and selects with Enter or Space; games/block-game/BlockGameSlots.svelte: disables every slot at game over so no drag or selection starts; games/block-game/BlockGameBoard.svelte: turns cells into row-and-column destination buttons while a slot is selected, marks fitting, blocked, and clearing previews, and stays a labelled image with no cell controls while no slot is selected or a shape is dragged; games/block-game/BlockGamePlayScreen.svelte: selects a slot and a destination cell, moves focus to the first destination cell after a keyboard slot selection, previews the focused cell, places the shape, saves the placement move, and shows the next hand after the third placement; games/block-game/BlockGamePlayScreen.svelte: refuses an activated empty slot with its message and marks that slot, and ignores slot activation after game over
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-40: Keep Block Game cleared cells and refused slots clear under reduced motion
  - Milestone: M4
  - Component: Web App
  - Unit tests: games/block-game/BlockGameClearEffect.svelte: shows a static highlight on every cleared cell under reduced motion and the flash under normal motion, while keeping the points and cheer words; games/block-game/BlockGameSlots.svelte: shakes the returned slot under normal motion and gives it a static error border under reduced motion; games/block-game/BlockGamePlayScreen.svelte: passes the device reduced-motion preference to cleared cells and the returned slot
  - Done when: listed unit tests pass and all previously passing tests still pass
- [x] T-41: Verify Block Game placement components with V3 unit tests
  - Milestone: M4
  - Component: Web App
  - Unit tests: games/block-game/BlockGamePlayScreen.svelte: refuses a destination where the shape does not fit with its message and sound while keeping the shape selected, deselects or switches the slot on request, still places a dragged shape with its landing and line-clear preview, cancels a drag without a move, and shows the score, streak, and lines with the clear effect and game over panel; games/block-game/BlockGameOptionsForm.svelte: submits an empty options object and shows no game options; games/block-game/BlockGameShape.svelte: draws only the shape's own blocks at its fixed colour; games/block-game/BlockGamePlayScreen.svelte: plays the picked-up, placement, line-clear, refusal, and game-over sounds, with the game-over sound alone when a placement ends the game
  - Done when: listed unit tests pass and all previously passing tests still pass
- [ ] T-42: Verify Block Game drag, preview, description, and sound helpers with V3 unit tests
  - Milestone: M4
  - Component: Web App
  - Unit tests: games/block-game/drop-target: snaps a dragged shape to the nearest cell, pulls it back from an edge, lifts a touch drag above the finger, and gives no target off the board; games/block-game/placement-preview: shows the covered and clearing cells for a fitting drop, marks an occupied drop as not fitting, and throws for a drop target that sticks out of the board; games/block-game/describe-shape: describes a shape's block count and size for an accessible name; games/block-game/block-game-sounds: maps each Block Game event to a sound, rings more bells for more lines or a streak, and lists every sound to preload
  - Done when: listed unit tests pass and all previously passing tests still pass
- [ ] T-43: Verify Block Game fit helpers and line scoring with V3 unit tests
  - Milestone: M4
  - Component: Block Game Rules
  - Unit tests: board: turns a row and column into the reading-order cell index and back for the fixed 10 by 10 board; shape-fit: reports whether a shape fits at a position or anywhere, lets a shape wrap a filled cell in a bounding-box gap, and previews the rows and columns a placement would clear; shape-fit: throws when asked for the lines a shape would clear where it does not fit; place-shape: clears full rows and columns together, counts the crossing cell once, scores one point per placed block plus 10 times the squared line count times the streak, and extends or resets the streak
  - Done when: listed unit tests pass and all previously passing tests still pass
