---
name: implementation
description: How to execute and check Phase 7 (writing code task by task to pass tests and finishing the active milestone). Use whenever TASKS.md says the current phase is Phase 7 (Implementation), or when implementing code or fixing bugs.
---

# Implementation (Phase 7)

## Purpose

Implements the active milestone task by task in source code until every test passes, verifies the entire project from unit tests up to acceptance tests, and confirms the code matches the approved design documents.

## Boundaries

Goes in:

- Production source code matching the exact modules, public signatures, data schemas, and error behavior in `MODULES/<component>.md` and `ARCHITECTURE.md`.
- Task completion updates in `TASKS.md` (`TASK LIST`, `STATUS`, `HANDOVER`).

Never goes in:

- Editing or weakening existing tests to make broken code pass. If a test or document appears wrong, stop and tell the user so it can be fixed via going back up.
- Extra features, public functions, or behavior not described in `MODULES/<component>.md` and `SYSTEM.md`.
- Skipping build, lint, typecheck, or regression test runs.

## Complete enough

Complete enough means every task for the active milestone in `TASK LIST` is checked off and committed, build/lint/typecheck and all four test levels pass across the entire project (including all earlier milestones), no test files were weakened, and the code matches `MODULES/<component>.md` and `ARCHITECTURE.md`.

## Steps

1. Confirm Phase 6 (Tests) is approved in `TASKS.md`.
2. Work through `TASK LIST` in `TASKS.md` one task at a time, in order. For each task:
   - Read the task and its component's `MODULES/<component>.md`.
   - Write the simplest code following `CODE STYLE` in `AGENTS.md` to make the task's unit tests pass.
   - Run the task's unit tests and all previously passing tests. If an older test fails, fix your code, never the test.
   - If you discover a missing function, wrong contract, or wrong requirement, stop and follow going back up in `AGENTS.md`.
   - Mark the task done in `TASKS.md` and commit the task as one logical change.
3. After the last task in the milestone, run full verification from `TESTING.md` across the entire project in this order:
   - Build / typecheck
   - Lint
   - Unit tests
   - Integration tests
   - System tests
   - Acceptance tests
4. Stop at the first failure. If the code is wrong, fix it and re-run verification from the top. If a document is wrong, stop and go back up.
5. Self-check the milestone against the checklist below and fix any failures.
6. Run `implementation-reviewer` in a fresh session with the milestone number, project files, and this skill. Fix any findings and re-run full verification until it returns PASS.
7. Present the verification results, review outcome, and any manual acceptance checks to the user for milestone sign-off. Once approved, record the approval date in `STATUS`, update `HANDOVER` in `TASKS.md`, commit, and move to Phase 5 for the next milestone (or finish if all milestones are complete).

## Bug fix loop

For a bug fix after a milestone is complete:

1. Identify the highest layer affected. If it is `REQUIREMENTS.md`, `SYSTEM.md`, or `ARCHITECTURE.md`, go back up first.
2. Write a failing test reproducing the bug at the lowest applicable test level.
3. Fix the code until the new test and the full verification suite pass, updating `MODULES/<component>.md` in the same commit if internals changed.

## Checklist

1. Every task for the active milestone in `TASK LIST` is marked done and committed in small logical commits.
2. Build/typecheck, lint, unit tests, integration tests, system tests, and acceptance tests all pass across the entire project.
3. No test file from Phase 6 or earlier milestones was edited or weakened to make code pass (check git history; any test change requires prior user approval).
4. Every public function and type in the touched components matches `MODULES/<component>.md` (exact signatures, errors, and owned data schemas), and connections match `ARCHITECTURE.md`.
5. Code follows `CODE STYLE` in `AGENTS.md` (clear names, why-comments only, focused structure, explicit error handling, strict types, no hardcoded secrets/env config).
6. No undescribed behavior or out-of-scope feature was added beyond `SYSTEM.md`.
