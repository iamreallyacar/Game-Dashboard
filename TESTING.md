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

- M3 test files are grouped by the planned task list: Web App reduced-motion, tap, sound, and component tests for T-29 to T-34, Number Game Rules for T-35 to T-37, and Seeded Random for T-38. The M3 acceptance files are `M3_matches.spec.ts`, `M3_add_numbers_hints.spec.ts`, `M3_stages_game_over.spec.ts`, `M3_feedback.spec.ts`, and `M3_motion.spec.ts`.

- M4 test files are grouped by the planned task list: Web App selection, slots, board, clear-effect, and play-screen component tests for T-39 to T-41, Web App drop, preview, description, and sound unit tests for T-42, and Block Game Rules board, shape-fit, and line-scoring unit tests for T-43. The M4 acceptance files are `M4_block_pages.spec.ts`, `M4_block_placement.spec.ts`, `M4_block_scoring.spec.ts`, `M4_block_finish.spec.ts`, and `M4_block_motion.spec.ts`.

- M5 test files are grouped by the planned task list: Web App `SoundToggle`, `App`, and muted feedback component tests for T-44 and T-46, Web App sound-player and clip-credits unit tests for T-45, T-47, and T-48, and the acceptance file `M5_mute.spec.ts` for REQ-15.8 and REQ-20.2 to REQ-20.6. SYS-23 and SYS-39 act only in the browser or in the shipped credits document, so M5 adds no system test file.

- M6 test files are grouped by the planned task list: Release Package `release-check` and `release-check-cli` unit tests for T-49 to T-52, Game Server `start-game-server` unit tests for T-53, and Web App `start-browser-app` unit and production-build tests for T-54. The M6 system files are `SYS_34_37_release_runtime.test.ts` for the built-server health and persistence route and the shipped release checks, and `SYS_38_40_release_contents.test.ts` for the shipped licence, example settings, and tracked-file secret scan. M6 adds no Playwright acceptance file because it changes release contents and startup wiring, not user-facing screens.

- Browser-only unit tests, such as `tests/unit/web-app/reduced-motion-preference.test.ts`, declare `// @vitest-environment jsdom` just like component tests.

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

- Approved M3 Phase 6 stubs (2026-12-05): `apps/web/src/games/reduced-motion-preference.svelte.ts` declares `createReducedMotionPreference(): { readonly reduced: boolean; dispose(): void }` but always reports normal motion. `NumberGameMatchEffect.svelte` and `NumberGameBoard.svelte` declare the `reducedMotion` props from their Phase 5 signatures, and `NumberGamePlayScreen.svelte` passes the stub preference to the board. Phase 7 replaces the stub and renders the static highlight. No existing test assertion was edited or weakened.

- Approved M3 test-harness fix (2026-12-05): `tests/acceptance/m2-helpers.ts` sets `PRAGMA busy_timeout = 5000` in `withDatabase`, so a reset waits for the running acceptance server's short write lock instead of failing with `database is locked`.

- Approved M4 Phase 6 stubs (2026-12-05): `apps/web/src/games/block-game/block-game-selection.ts` declares the Phase 5 selection, preview, move, and destination signatures and throws a not-implemented error. `BlockGameBoard.svelte` and `BlockGameSlots.svelte` declare their Phase 5 selection and reduced-motion props, `BlockGameClearEffect.svelte` declares its `reducedMotion` prop, and `BlockGamePlayScreen.svelte` passes placeholder selection state and `false` motion values. Phase 7 replaces the stub and wires the real behavior. No existing test assertion was edited or weakened.
- Approved M4 test-harness extension (2026-12-05): `tests/acceptance/m2-helpers.ts` `seedBlockSave` accepts optional `streak` and `randomState` values so M4 acceptance tests can seed a streak and a next hand without changing any existing call.

- Approved M5 Phase 6 stub (2026-12-05): `apps/web/src/audio/clip-credits.ts` declares the Phase 5 `findClipCreditProblems(markdown, clipFileNames): readonly string[]` signature and throws a not-implemented error. Phase 7 replaces the stub. No existing test assertion was edited or weakened.

- Approved M6 Phase 6 stubs (2026-12-06): `scripts/release-check.ts` declares `checkContainerRelease`, `checkDirectInstallRelease`, `checkLicence`, `checkExampleSettings`, `findTrackedSecretProblems`, and `TrackedFile` from `MODULES/release-package.md` and throws a not-implemented error. `scripts/release-check-cli.ts` declares `runReleaseCheckCli(rootDirectory): Promise<ReleaseCheckCliResult>` and throws a not-implemented error. `apps/server/src/start-game-server.ts` declares `StartGameServerOptions`, `RunningGameServer`, and `startGameServer` from `MODULES/game-server.md` and rejects with a not-implemented error. `apps/web/src/start-browser-app.ts` declares `startBrowserApp(): void` from `MODULES/web-app.md` and throws a not-implemented error. The root `tsconfig.json` includes `scripts/*.ts` so the release check type checks with the project. Phase 7 replaces each stub. No existing test assertion was edited or weakened.

- Approved M6 release-test harness notes (2026-12-06): the Docker daemon is not running in this environment, so no test opens a Docker socket. Container behavior is checked deterministically in two ways: the shipped `Dockerfile`, `compose.yaml`, `GUIDE.md`, `package.json`, `LICENSE`, and `.env.example` are checked as release artifacts through `release-check`, and the built server is started directly on Node.js 24 with container-like `HOST=0.0.0.0`, a test port, and a temporary `DATA_DIR` to check `GET /api/health` and persistence across a restart. The CLI tests build a temporary git fixture from the shipped release files, so they do not depend on the repository's own tracked-file list. The production browser build test writes to a temporary `--outDir`, so it never clears the shared `apps/web/dist` while another test reads it.

## PASS AND FAIL EXPECTATIONS

The M6 test run is a brownfield split, not a greenfield all-red run.

- New tests for M6 behavior that is still missing must fail because the behavior is absent, not because of a syntax, import, or fixture error. The M6 expected-red set covers the four Phase 6 stubs: the 26 `release-check` and `release-check-cli` unit tests for T-49 to T-52, the three `start-game-server` unit tests for T-53, the two `start-browser-app` page-mount unit tests for T-54, and the five system tests that call the release checks for SYS-34, SYS-37, SYS-38, and SYS-40. That is 36 expected-red Vitest tests.
- The expected-red release-check tests must fail at the not-implemented stub, never at a missing file or fixture. The expected-red `start-browser-app` tests must fail at the not-implemented mount stub or its message naming `#app`, never at a broken jsdom render.
- Backfill tests for behavior that already works must pass immediately. This includes the production browser build test, which already emits hashed JavaScript and CSS plus separate sound clips, the direct Node.js 24 built-server health and persistence case, and the direct Node.js 24 startup case for SYS-37. Every M1 to M5, system, integration, and brownfield test outside the expected-red set also keeps passing.
- A backfill test that fails is a regression in the test harness or test code, not an expected red test.
- The M6 run reports 1020 Vitest tests: 984 passed and 36 expected-red failed. The 36 failures are exactly the expected-red set above. The existing Playwright acceptance suite stays at 236 passing cases because M6 adds no acceptance file.

The M5 test run is a brownfield split, not a greenfield all-red run.

- New tests for M5 behavior that is still missing must fail because the behavior is absent, not because of a syntax, import, or fixture error. The M5 expected-red set covers the mute control text, accessible name, and pressed state, and the new clip credits check: the three SoundToggle component tests for the on text, the off text, and the stored off choice, the App header-control component test, the five clip-credits unit tests, and `REQ_20_5_SYS_23` on both viewports. That is 9 expected-red Vitest tests and 2 expected-red Playwright cases.
- The expected-red mute control tests must fail at the missing `Sound on. Mute sound` or `Sound off. Unmute sound` accessible name or the missing `aria-pressed`, never at a missing header or a broken render. The expected-red clip-credits tests must fail at the not-implemented stub, never at a missing file or fixture.
- Backfill tests for behavior that already works must pass immediately. This includes the SoundToggle player and storage write test, both per-device sound-player tests, the Number Game and Block Game muted feedback component tests, and the three backfill acceptance cases for the header control on every page, muting and unmuting sounds and words, and the separate device at both viewports. Every M1 to M4, system, integration, and brownfield test outside the expected-red set also keeps passing.
- A backfill test that fails is a regression in the test harness or test code, not an expected red test.
- No system test is added for M5 because SYS-16, SYS-23, and SYS-39 act only in the browser or in the shipped credits document. The acceptance tests carry SYS-16 and SYS-23, and the clip-credits unit tests carry SYS-39 and REQ-20.8.

The M4 test run is a brownfield split, not a greenfield all-red run.

- New tests for M4 behavior that is still missing must fail because the behavior is absent, not because of a syntax, import, or fixture error. The M4 expected-red set covers two-selection and keyboard placement and Block Game reduced-motion feedback: the three `block-game-selection` unit tests, the five `BlockGameSlots` component tests (buttons, activation, keyboard, reduced-motion static error border, and game-over disabling), the `BlockGameBoard` destination-button and reduced-motion highlight tests, the `BlockGameClearEffect` reduced-motion test, the three `BlockGamePlayScreen` selection tests, the `BlockGamePlayScreen` two-selection refusal test, and the two `BlockGamePlayScreen` reduced-motion tests. That is 17 expected-red Vitest tests.
- The five expected-red Playwright cases are `REQ_17_2` (select a slot then a cell), `REQ_17_3` (refused selection), `REQ_17_4` (selection preview), and the two `REQ_20_7_SYS_24` reduced-motion cases. Each runs at both viewports, so that is 10 expected-red Playwright runs.
- The expected-red Playwright cases must fail at the missing slot button, destination cell, static highlight, or static error border, never at a missing board, a broken fixture, or a refused database write.
- Backfill tests for behavior that already works must pass immediately. This includes Block Game drag placement, landing and line-clear previews, fixed colours wrapping a filled gap, wrong-placement feedback and sound, score, streak, and line status, line and column scoring, the game over panel, result recording, slot freeing, play-page delivery, the block-game rules and sounds, and every M1, M2, M3, system, integration, and brownfield test outside the expected-red set.
- A backfill test that fails is a regression in the test harness or test code, not an expected red test.

The M3 test run is a brownfield split, not a greenfield all-red run.

- New tests for M3 behavior that is still missing must fail because the behavior is absent, not because of a syntax, import, or fixture error. The M3 expected-red set covers only T-29: the three `reduced-motion-preference` unit tests (the Phase 6 stub reports normal motion and installs no listener), the `NumberGameMatchEffect` static-highlight component test, the `NumberGamePlayScreen` reduced-motion component test, and `REQ_20_7_SYS_24` static-highlight acceptance test on both viewports. That is 5 expected-red Vitest tests and 2 expected-red Playwright test cases. Every other new M3 test is expected green.
- The expected-red acceptance case must fail at `.static-highlight` count 2, never at a missing board, a broken click, or a fixture error.
- Backfill tests for behavior that already works must pass immediately. This includes Number Game board, pair, line-of-sight, scoring, Add Numbers, hint, stage clear, stage board, stuck and game over rules, Seeded Random, Number Game taps, sound mapping, the sound player, bells, timed state, the Number Game board, action bar, status bar, points pop-up, game over panel, play screen matches and actions, and every M1, M2, system, integration, and brownfield test outside the T-29 expected-red set.
- A backfill test that fails is a regression in the test harness or test code, not an expected red test.

The M2 test run was a brownfield split, not a greenfield all-red run.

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

- `tests/acceptance/m3-helpers.ts` reads the board back from the numbered button labels, clicks reading-order indexes, seeds and opens Number Game saves, and installs the audio recorder that replaces `AudioContext`, `OscillatorNode`, and `GainNode` with counters for tone and clip starts.
- M3 play-screen and match-effect component tests mock `audio/sound-player` because jsdom has no `AudioContext`; the tests assert the sound passed to `play` and the cheer words it returns.
- The `PointsPopUp` reduced-motion fade is checked in the real browser by `REQ_20_7_SYS_24`, because jsdom does not apply `prefers-reduced-motion` media queries.
- Playwright acceptance tests use exact cell labels such as `Row 3, column 5: 7`, scope status values to `.status-bar dd`, and scope slot values to the slot card. They never match slot titles, scores, or hidden options with an unscoped substring.
- `tests/acceptance/m4-helpers.ts` reads the Block Game board colours and filled cells, opens seeded Block Game saves, selects slots and destination cells, and drags a shape from its slot to a named cell. The drag helper uses a small in-cell bias and the touch lift so the drop lands on the named cell at both viewports.
- The Block Game reduced-motion tests use the DOM markers `.static-highlight` for cleared cells and `.static-error` on the returned slot, matching the Number Game marker convention. Phase 7 must render those markers when the device asks for reduced motion.
- M5 acceptance tests mute through the header control and use the M3 audio recorder to check that a muted pair clear starts no audio and shows no cheer words, then unmute and clear the next pair. The separate device case opens a second browser context so the two devices keep separate local storage.
- The M5 component and unit tests use the real `SoundPlayer` with `MemoryStorage` where the device storage behavior is under test, and a mutable sound-player mock where a play screen only needs to receive words or no words.
