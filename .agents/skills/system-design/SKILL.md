---
name: system-design
description: How to write and check Phase 2 (SYSTEM.md). Use whenever TASKS.md says the current phase is Phase 2 (System design), or when creating or editing SYSTEM.md.
---

# System design (Phase 2)

## Purpose

Defines what the system does seen strictly from the outside as one sealed box: inputs, outputs, external interfaces, visible errors, quality targets, and constraints. Every item traces upward to `REQ` IDs in `REQUIREMENTS.md` (or states an external constraint with its reason).

## Boundaries

Goes in:

- BEHAVIOR: numbered items (`SYS-1`, `SYS-2`, ...) with exact external inputs, expected outputs, and visible error cases.
- EXTERNAL INTERFACES: people, external services, files, or hardware the system interacts with, plus what happens on invalid input, unavailable dependencies, or limits.
- QUALITY TARGETS: measurable limits with numbers (speed, size, concurrency), taken from requirements or user constraints.
- CONSTRAINTS: outside rules the system must obey (OS, platform, required integrations, legal rules) with reasons.

Never goes in:

- Internal components, database tables, classes, function names, or how logic works inside.
- Invented behavior that serves no `REQ` and is not a stated constraint.

Litmus test: a tester who can only touch the outside of the system (UI, CLI, API, or files) could verify every `SYS` item, and nothing in `SYSTEM.md` would change if the inside were completely rewritten.

## Complete enough

Complete enough means every `REQ` and acceptance criterion in `REQUIREMENTS.md` can be satisfied by the `SYS` items, every external interface defines its main failure cases, and a tester could write black-box tests directly from each `Check` without guessing inputs or outputs. Do not invent quality targets with made-up numbers; ask the user or omit if none apply.

## Template

```
# System design

## BEHAVIOR

### SYS-<number>: <short title>

Serves: REQ-<number>

<One sentence saying what the system does from the outside.>

Check:

- Input: <exact input with concrete values>
- Expected: <exact output or observable result>
- Error: <exact bad input and expected error output, or "None">

## EXTERNAL INTERFACES

### SYS-<number>: <interface name>

Serves: REQ-<number>

<One sentence saying what crosses the boundary.>

Check:

- Input: <exact input>
- Expected: <exact output>
- Failures: <invalid input, unavailable dependency, and limit behavior; write "Not applicable: <reason>" if one cannot happen>

## QUALITY TARGETS

### SYS-<number>: <target name>

Serves: REQ-<number>

<One sentence with a concrete number.>

Check:

- Measure: <how it is measured from outside>
- Expected: <number and unit>

## CONSTRAINTS

### SYS-<number>: <constraint name>

Reason: <why this outside rule applies>

<One sentence stating the rule.>

Check:

- Input: <what is tested>
- Expected: <what proves the rule is obeyed>
```

## Example

Good:

```
### SYS-1: Mark a task as done

Serves: REQ-1

Running `todo done <title>` marks the matching task as done in the saved list.

Check:

- Input: list has "Buy milk" and "Call Sam" (not done); run `todo done "Buy milk"`
- Expected: exit code 0; running `todo list` prints "Done: Buy milk" and "To do: Call Sam"
- Error: run `todo done "Walk dog"` -> prints `No task named "Walk dog"` to stderr, exits with code 1, list unchanged
```

Bad:

- "TaskService.markDone updates the SQLite tasks table" (internal component, function, and storage detail).
- "Responds quickly to user input" (vague word, no concrete input or measurement).

## Steps

1. Confirm Phase 1 (`REQUIREMENTS.md`) is approved in `TASKS.md`.
2. Define the external interface style (CLI, API, UI, files) matching user constraints; if not yet decided, ask the user before drafting.
3. Map every `REQ` and acceptance criterion to one or more `SYS` items with exact checks and visible errors.
4. Add EXTERNAL INTERFACES, QUALITY TARGETS (only if required), and CONSTRAINTS.
5. Self-check `SYSTEM.md` against the checklist below and fix any failures.
6. Run the `system-design-reviewer` subagent in a fresh session with only `README.md`, `REQUIREMENTS.md`, `SYSTEM.md`, and this skill. Fix findings until it returns PASS.
7. Present `SYSTEM.md` to the user and stop for approval. Once approved, update STATUS in `TASKS.md` and commit.

## Checklist

1. Every `REQ` and acceptance criterion in `REQUIREMENTS.md` can be met by the `SYS` items that serve it.
2. Every `SYS` item has a unique ID and either a valid `Serves: REQ-...` line or a `Reason:` line for a constraint (no scope creep).
3. Every item passes the litmus test (strictly external view; zero internal components, tables, classes, or function names).
4. Every `Check` has concrete inputs and concrete expected outputs or measurements, with no vague words.
5. Every external interface defines what happens on invalid input, unavailable dependency, and limits (or states why not applicable).
6. If any requirement cannot be met as written, stop and go back up to Phase 1 instead of silently changing behavior.
