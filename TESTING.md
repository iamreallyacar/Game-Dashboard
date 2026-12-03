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

- Acceptance tests live in `tests/acceptance/` and their names include the criterion they check, such as `REQ_1_1`. Playwright runs them in a real Chromium browser at the phone and laptop viewports.
- System tests live in `tests/system/` and their names include the system item they check, such as `SYS_26`. They exercise the server from outside through its HTTP interface or Fastify injection, and they spawn the built entry point where startup behavior is under test.
- Integration tests live in `tests/integration/` and their names include the connection they check, such as `CON_1`. They wire two real components together rather than replacing either with a mock.
- Unit tests live in `tests/unit/` and their names start with the module name from `MODULES/<component>.md` and a short behavior, such as `contract-check_returns_ok_with_the_typed_value_when_a_value_matches`.
- Svelte component tests live in `tests/components/` and their names start with the component file and a short behavior, such as `pages_DashboardPage_renders_both_games_with_names_descriptions_and_links`.
- Component tests declare their browser environment with `// @vitest-environment jsdom` at the top of the file. Plain unit tests run in the Node environment.

## BROWNFIELD TESTS

The existing tests next to the source stay in place and keep running. They do not carry V3 trace IDs because they were written before this workflow, so they are backfill regression tests.

- `packages/*/src/**/*.test.ts` map to the V3 unit level.
- `apps/server/src/database/**`, `apps/server/src/games/**`, `apps/server/src/config.test.ts`, and `apps/server/src/http-error.ts` tests map to the V3 unit level.
- `apps/server/src/routes/**/*.test.ts` map to the V3 system level for the server, even though they live beside the code.
- `apps/web/src/**/*.test.ts` map to the V3 unit and Svelte component levels, depending on whether they mount a component.

The new V3 tests in `tests/` are the traceability source for M1. Existing tests are kept as extra regression coverage and must not be edited, weakened, or deleted.

## PASS AND FAIL EXPECTATIONS

The M1 test run is a brownfield split, not a greenfield all-red run.

- New tests for M1 behavior that is still missing must fail because the behavior is absent, not because of a syntax, import, or fixture error. In M1 this includes `checkContractValue`, the shared request identifier and health schemas, outgoing browser request validation, the `/api` JSON not-found boundary, the game page player picker, and the acceptance player flow.
- Backfill tests for behavior that already works must pass immediately. This includes the existing server routes, player storage, configuration, data folder setup, migrations, browser routing, device identity, browser game registry, dashboard page, and not-found page.
- A backfill test that fails is a regression in the test harness or test code, not an expected red test.

## FIXTURES AND NOTES

- `tests/helpers/server.ts` builds the real server with an isolated in-memory database, starts it on a real HTTP port, serves a temporary browser build, and spawns the built entry point for configuration and persistence checks.
- `apps/web/src/test-support/memory-storage.ts` is the in-memory local storage used by device identity and component tests.
- Playwright starts the built server with `DATA_DIR=.playwright-data`, which is ignored by git and cleared before each acceptance run.
- Tests that import `@local/game-server-api` use its built `dist` output, the same as the apps. Build the workspaces before running those tests.
- Tests that mount Svelte components use `@testing-library/svelte` and jsdom. Each component test file cleans up with `cleanup()` after every test.
