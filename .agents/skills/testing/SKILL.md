---
name: testing
description: How to write and check Phase 6 (TESTING.md and failing tests for the active milestone). Use whenever TASKS.md says the current phase is Phase 6 (Tests), or when writing tests before implementation.
---

# Tests (Phase 6)

## Purpose

Writes automated tests for the active milestone before writing production code, and confirms they fail for the right reason (missing behavior, not broken test code). Every test traces upward to one specific item in `REQUIREMENTS.md`, `SYSTEM.md`, `ARCHITECTURE.md`, or `MODULES/<component>.md`.

## Boundaries

Goes in:

- `TESTING.md` (created on M1 and updated as needed): test frameworks, folder layout, exact test naming convention carrying trace IDs, fixtures/helpers, and exact verification commands (build, lint, typecheck, and each test level).
- Acceptance tests: check acceptance criteria (`REQ-X.Y`) completed by this milestone; for browser UI actions that open a view or form, assert the revealed element is visible in the viewport rather than merely present off-screen in the DOM.
- System tests: check `SYS` items (or the active milestone's scoped slice of a cross-cutting `SYS` item) delivered by this milestone from the outside only.
- Integration tests: check `CON` connections used by this milestone between real components.
- Unit tests: check every planned `<module>: <behavior>` listed in `MODULES/<component>.md` for this milestone.
- Minimal empty stubs matching the exact Phase 5 signatures (raising `NotImplementedError` or equivalent) ONLY if needed so tests compile and run cleanly in the project's language.

Never goes in:

- Real production logic (that belongs in Phase 7).
- Tests that only verify what a mock returns, tests with no assertions, or tests for internal private implementation details.
- Invented inputs or expected outputs that contradict the approved documents.

## Complete enough

Complete enough means every acceptance criterion completed by this milestone, every `SYS` item (or milestone-scoped slice) it delivers, every `CON` it uses, and every planned unit test in `MODULES/<component>.md` has a corresponding test carrying its exact ID, all new tests execute and fail because the behavior is not implemented yet, and any previously passing tests from earlier milestones still pass.

## Template

`TESTING.md`:

```
# Testing

## COMMANDS

- Build / typecheck: `<command>`
- Lint: `<command>`
- Unit tests: `<command>`
- Integration tests: `<command>`
- System tests: `<command>`
- Acceptance tests: `<command>`

## LAYOUT AND NAMING

- Acceptance (`tests/acceptance/`): name includes `REQ_<X>_<Y>`
- System (`tests/system/`): name includes `SYS_<X>`
- Integration (`tests/integration/`): name includes `CON_<X>`
- Unit (`tests/unit/`): name includes `<module>_<behavior>`

## FIXTURES AND NOTES

- <Shared test helpers, temporary data setup, or known manual-only checks>
```

## Example

Good:

```python
def test_SYS_1_mark_task_as_done(todo_cli):
    todo_cli.seed([("Buy milk", False), ("Call Sam", False)])
    result = todo_cli.run("done", "Buy milk")
    assert result.exit_code == 0
    assert "Done: Buy milk" in todo_cli.run("list").stdout
    assert "To do: Call Sam" in todo_cli.run("list").stdout
```

Bad:

- `def test_done():` with no trace ID in the test name.
- Mocking the function under test so the test passes even if production code is deleted.
- Tests failing due to syntax errors, wrong imports, or broken fixtures instead of missing behavior.

## Steps

1. Confirm Phase 5 (Module design) is approved in `TASKS.md`.
2. Create or update `TESTING.md` with the test commands, layout, and naming rules.
3. If needed for compilation or imports, add minimal empty stubs matching the exact signatures in `MODULES/<component>.md` that fail with not-implemented errors.
4. Write acceptance, system, integration, and unit tests for the active milestone using the concrete values from the approved documents. Name every test with the item it checks.
5. Run all tests. Confirm every new test fails for missing behavior (not syntax or fixture errors) and every earlier milestone's test still passes.
6. Self-check the tests and `TESTING.md` against the checklist below and fix any failures.
7. Run `testing-reviewer` in a fresh session with only the documents, test files, and this skill. Fix findings until it returns PASS.
8. Present the test list and failure summary to the user and stop for approval. Once approved, update STATUS in `TASKS.md` to Phase 7 and commit.

## Checklist

1. `TESTING.md` exists and lists runnable commands for build/typecheck, lint, and every test level, plus layout and naming rules.
2. Every acceptance criterion completed by this milestone, every `SYS` item (or milestone-scoped slice) it delivers, every `CON` it uses, and every planned unit test in `MODULES/<component>.md` has a test carrying its exact trace ID.
3. Every test uses concrete inputs and expected outputs matching the approved document it traces to (or notes manual-only checks in `TESTING.md` if automation is impossible).
4. Every test asserts real observable behavior and would fail if the behavior broke (no empty assertions, no skipped tests, no mock-only tests).
5. All new tests run and fail due to missing implementation rather than syntax, import, or fixture errors, and no earlier passing test was broken or edited.
6. No real production implementation was written during Phase 6 (only minimal stubs if needed to run tests).
