---
name: requirements
description: How to write and check Phase 1 (REQUIREMENTS.md). Use whenever TASKS.md says the current phase is Phase 1 (Requirements), or when creating or editing REQUIREMENTS.md.
---

# Requirements (Phase 1)

## Purpose

Defines who the users are, what they must be able to do, and how we know each need is met. Every item traces upward to PURPOSE and SCOPE in `README.md`.

## Boundaries

Goes in:

- USERS: who uses the project.
- REQUIREMENTS: numbered needs (`REQ-1`, `REQ-2`, ...) in plain language, each with observable acceptance criteria (`REQ-1.1`, `REQ-1.2`, ...) in Given / When / Then format using concrete values.
- BACKLOG: out-of-scope or later-version ideas parked out of the way.

Never goes in:

- Technology, frameworks, UI widgets, CLI flags, API endpoints, file formats, or component names.
- Internal build needs like CI, linting, or code coverage (those belong in `TESTING.md`).
- Unmeasurable words like fast, easy, simple, intuitive, or user-friendly.

Litmus test: a non-programmer could confirm every requirement, and every requirement would still be true if the project were rebuilt with completely different technology.

## Complete enough

Complete enough means every in-scope item in `README.md` is covered by at least one `REQ`, every `REQ` has at least one concrete acceptance criterion (covering the main path and any key user-visible failure), and nothing out of scope was added. Do not invent extra features or minor edge cases the user did not ask for.

## Template

```
# Requirements

## USERS

- <User type>: <one sentence describing them>

## REQUIREMENTS

### REQ-<number>: <short title>

A <user> can <do something> so that <outcome they care about>.

Acceptance criteria:

- REQ-<number>.1: Given <starting state with concrete values>, when <user action>, then <observable result with concrete values>.

## BACKLOG

- <Deferred idea, or "None">
```

## Example

Good:

```
### REQ-1: Finish a task

A person can mark a task as done so that finished work is separated from remaining work.

Acceptance criteria:

- REQ-1.1: Given a list with "Buy milk" and "Call Sam" both not done, when the person marks "Buy milk" as done, then "Buy milk" appears as done and "Call Sam" stays not done.
- REQ-1.2: Given a list without "Walk dog", when the person tries to mark "Walk dog" as done, then the person is told no such task exists and the list does not change.
```

Bad:

- "The app has a fast checkbox calling POST /tasks/done" (uses UI/API tech and vague word "fast").
- Missing concrete values like "Given some tasks, when completed, then it works" (not testable).

## Steps

1. Confirm Phase 0 (`README.md`) is approved in `TASKS.md`.
2. List the users and break each in-scope item from `README.md` into `REQ` items.
3. Write concrete Given / When / Then acceptance criteria for each `REQ`. Park any extra ideas in BACKLOG.
4. Self-check `REQUIREMENTS.md` against the checklist below and fix any failures.
5. Run the `requirements-reviewer` subagent in a fresh session with only `README.md`, `REQUIREMENTS.md`, and this skill. Fix findings until it returns PASS.
6. Present `REQUIREMENTS.md` to the user and stop for approval. Once approved, update STATUS in `TASKS.md` and commit.

## Checklist

1. Every in-scope item in `README.md` is covered by at least one `REQ`, and no `REQ` covers out-of-scope work or contradicts `README.md`.
2. Every `REQ` ID and criterion ID (`REQ-X.Y`) is unique and follows the template.
3. Every `REQ` passes the litmus test (plain user language, zero technology, UI/CLI/API, or internal details).
4. Every `REQ` has at least one Given / When / Then acceptance criterion with concrete, observable values and no vague words.
5. No two requirements contradict each other, and none depends on an unanswered user question.
