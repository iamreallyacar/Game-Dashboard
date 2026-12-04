# Testing

## COMMANDS

- Build and typecheck: `npm run build && npm run typecheck`
- Lint: `npm run lint`
- Format check: `npm run format:check`
- Unit tests: `npx vitest run tests/unit`
- Svelte component tests: `npx vitest run tests/components`
- Integration tests: `npx vitest run tests/integration`
- System tests: `npm run build && npx vitest run tests/system`
- Playwright acceptance tests: `npm run build && npx playwright test`
- Existing brownfield tests: `npx vitest run packages apps`
- Every Vitest test, old and new: `npm test`

The acceptance command needs Chromium for Playwright. Install it once with `npx playwright install chromium`.

## LAYOUT AND NAMING

- Acceptance tests live in `tests/acceptance/` and their names include the criterion they check, such as `REQ_3_1`. Playwright runs them in a real Chromium browser at the phone and laptop viewports.
- System tests live in `tests/system/` and their names include the system item they check, such as `SYS_28`. They exercise the server from outside through its HTTP interface or Fastify injection, and they spawn the built entry point where startup behavior is under test.
- Integration tests live in `tests/integration/` and their names include the connection they check, such as `CON_5`. They wire two real components together rather than replacing either with a mock.
- Unit tests live in `tests/unit/` and their names start with the module name from `MODULES/<component>.md` and a short behavior, such as `contract-check_returns_ok_with_the_typed_value_when_a_value_matches`.
- Svelte component tests live in `tests/components/` and their names start with the component file and a short behavior, such as `pages_GamePage_renders_the_title_description_leaderboard_and_slot_list`.
- Component tests declare their browser environment with `// @vitest-environment jsdom` at the top of the file. Plain unit tests run in the Node environment.
- M2 test files are grouped by the planned task list: API Contract unit tests for T-10 and T-11, Game Server unit and route tests for T-12 to T-16, Web App and component tests for T-17 to T-23, Stored Value Checks for T-24, Number Game Rules for T-25 and T-26, and Block Game Rules for T-27 and T-28.

## BROWNFIELD TESTS

The existing tests next to the source stay in place and keep running. They do not carry V3 trace IDs because they were written before this workflow, so they are backfill regression tests.

- `packages/*/src/**/*.test.ts` map to the V3 unit level.
- `apps/server/src/database/**`, `apps/server/src/games/**`, `apps/server/src/config.test.ts`, and `apps/server/src/http-error.ts` tests map to the V3 unit level.
- `apps/server/src/routes/**/*.test.ts` map to the V3 system level for the server, even though they live beside the code.
- `apps/web/src/**/*.test.ts` map to the V3 unit and Svelte component levels, depending on whether they mount a component.

The new V3 tests in `tests/` are the traceability source for the milestones. Existing tests are kept as extra regression coverage and must not be edited, weakened, or deleted.

The approved M1 to M2 test transitions are:

- Game page flow: `tests/components/GamePage.test.ts` replaces the temporary M1 page-level `PlayerPicker` assertions with the M2 leaderboard, save slot list, and new-game setup flow while keeping the title, description, and no-sign-in checks. `tests/acceptance/M1_players.spec.ts` opens an empty slot's New game setup before reaching `PlayerPicker`; every REQ-2.1 to REQ-2.4 check and every `components/PlayerPicker.svelte` assertion stays intact.
- Single-player result contract (SYS-9 and SYS-30): `apps/server/src/routes/high-score-routes.test.ts` and `apps/server/src/routes/move-routes.test.ts` align their HTTP response assertions from legacy `playerIds` to single-player `playerId` (naming only the first stored player on a legacy multi-player result). No other M1 or brownfield test is edited.
- Approved M2 Phase 6 test-authoring fixes (2026-12-04): Playwright slot heading locators in `tests/acceptance/M2_slots.spec.ts`, `tests/acceptance/M2_saving.spec.ts`, and `tests/acceptance/M2_links.spec.ts` use `exact: true` so `Slot 1` does not match `Slot 10`; `REQ-8.2` uses `getByText('30', { exact: true })` and `REQ-8.3` uses `getByRole('cell', { name: '25', exact: true })` so score numbers do not match timestamps or player ID digits; `REQ-4.4` scopes the slot summary assertions to `slotCard(page, 1)` with exact numeric checks; `tests/acceptance/M1_players.spec.ts` asserts the visible setup heading `for <playerId>` instead of matching a hidden `<option>`; and redundant Phase 6 `as never` casts in `tests/components/TopResultsTable.test.ts`, `tests/components/PersonalBestsList.test.ts`, and `tests/components/SaveSlotList.test.ts` are removed now that the M2 contract types are implemented.

## PASS AND FAIL EXPECTATIONS

The M2 test run is a brownfield split, not a greenfield all-red run.

- New tests for M2 behavior that is still missing must fail because the behavior is absent, not because of a syntax, import, or fixture error. The M2 expected-red set covers the one-player `playerId` result shape, including the `TopResultsTable` row, the broken-save marker, omitting unreadable and orphan high scores before the limit, the lock-only save method, the `BrokenStoredValueError` boundary, the M2 high score query contract, the outgoing browser start and move contract checks, the exact Number Game summary detail fields, the lazy new-game options download, and the GamePage save slot, leaderboard, and new-game wiring.
- Backfill tests for behavior that already works must pass immediately. This includes browser play routes, device identity, the move sync retry schedule, save slot and move persistence, game registry validation, stored value checks, Number Game matching and game over, Block Game placement and game over, player bests, the play page notices, and every brownfield and M1 test outside the approved GamePage and M1_players navigation transition.
- The lock-only open route already leaves `lastPlayedAt` unchanged because the current update path reuses the stored value, so that HTTP assertion is expected green. The missing part is the dedicated `SaveSlotsStore.lockSave` method, whose unit test is expected red.
- A backfill test that fails is a regression in the test harness or test code, not an expected red test.
- The M2 acceptance tests also stay red until the M2 game page wiring exists. Their failures must point at the missing save slot list, leaderboard, new-game setup, or play link behavior, never at a broken selector or fixture.

## FIXTURES AND NOTES

- `tests/helpers/server.ts` builds the real server with an isolated in-memory database, starts it on a real HTTP port, serves a temporary browser build, and spawns the built entry point for configuration and persistence checks.
- `tests/helpers/m2.ts` holds the M2 builders: a valid Number Game state, a valid Block Game state, one-save insertion, one-result insertion, and fixed device and save identifiers. It uses the production stores so fixture rows move through the same foreign keys and check constraints as real data.
- `tests/acceptance/m2-helpers.ts` holds the Playwright helpers: unique player names, slot clearing, starting either game through the API, paired cell clicks, a Block Game drag, and direct SQLite seeding for saves, broken saves, and high scores.
- Playwright starts the built server with `DATA_DIR=.playwright-data`, which is ignored by git and cleared before each acceptance run. Acceptance fixtures open `.playwright-data/number-game-dashboard.sqlite` directly to place a readable save, a broken save, or a high score that the API has no route to create. They delete the rows they made before the test ends.
- Acceptance tests use a unique player name per test, clear the slots they use, and reset saves and high scores after every test through `resetGameData`. They never assume slot 1 is free unless the test clears it first.
- `apps/web/src/test-support/memory-storage.ts` is the in-memory local storage used by device identity and component tests.
- Tests that import `@local/game-server-api` use its built `dist` output, the same as the apps. Build the workspaces before running those tests.
- Tests that mount Svelte components use `@testing-library/svelte` and jsdom. Each component test file cleans up with `cleanup()` after every test.
- `tests/components/PlayPage.test.ts` replaces the shared sound player with a no-op mock, because jsdom has no `AudioContext` and the save queue is what the test checks.
- The high score store read takes an optional limit for the high score route. Unit tests call it without a limit so unreadable-result filtering and the limit stay in the route, as `MODULES/game-server.md` describes.
- The Phase 6 stubs are deliberately incomplete so the red tests run instead of failing to import: `SaveSlotsStore.lockSave`, `HighScoresStore.listPlayerResults`, `BrokenStoredValueError`, and the M2 high score query schemas. Phase 7 replaces each stub with its real behavior.
