# Tasks

## STATUS

- Current phase: Phase 5 (Module design)
- Active milestone: M2
- Approvals:
  - Phase 0 (Brief): 2026-12-03
  - Phase 1 (Requirements): 2026-12-03
  - Phase 2 (System design): 2026-12-03
  - Phase 3 (Architecture): 2026-12-03
  - Phase 4 (Milestones): 2026-12-03
  - Phase 5 (Module design, M1): 2026-12-03
  - Phase 6 (Tests, M1): 2026-12-03
  - Phase 7 (Implementation, M1): 2026-12-03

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

- Stopped at: Phase 7 (Implementation) for M1 is approved and committed. T-1 through T-9 are complete, all verification levels pass, and `implementation-reviewer` returned PASS.
- Next step: Begin Phase 5 (Module design) for M2. Update `MODULES/<component>.md` and the M2 task list in `TASKS.md` for the Web App, Game Server, API Contract, Stored Value Checks, Number Game Rules, and Block Game Rules, then run `module-design-reviewer` for each component.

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
