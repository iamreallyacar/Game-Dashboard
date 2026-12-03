---
name: module-design
description: How to write and check Phase 5 (MODULES/<component>.md and TASK LIST in TASKS.md). Use whenever TASKS.md says the current phase is Phase 5 (Module design), or when designing a component's internals for the active milestone.
---

# Module design (Phase 5)

## Purpose

Designs the inside of each component touched by the active milestone in `MODULES/<component>.md` and breaks the work into small coding tasks in `TASKS.md`. Every public function and schema traces upward to the component's `SYS` and `CON` IDs in `ARCHITECTURE.md`.

## Boundaries

Goes in:

- MODULES: internal files, classes, or function groups inside this one component, marked Public (called by another component or external interface) or Private.
- PUBLIC INTERFACE: exact function and type signatures in the project's language, the `CON` or `SYS` ID each serves, any `CON` IDs it calls, behavior, edge cases, and errors.
- OWNED DATA: schemas for the data this component owns in `ARCHITECTURE.md`.
- UNIT TESTS: planned unit tests listed as `<module>: <behavior>` covering each behavior, edge case, and error.
- TASK LIST (in `TASKS.md`): small, ordered coding tasks for this milestone.

Never goes in:

- The inside of any other component.
- Functions or schemas for future milestones.
- Changes to another component's connection contract or new user-visible behavior not in `SYSTEM.md` (if needed, stop and go back up).

Litmus test: the document describes only one component's internals for the current milestone, and someone could write its tests and code directly from the signatures without guessing types or error shapes.

## Complete enough

Complete enough means every `CON` (where this component answers) and every `SYS` item assigned to this component for the active milestone is covered by typed public signatures, every owned data item has a schema, every public function has at least one representative planned unit test for its main behavior plus representative tests covering each distinct edge-case or error category (group shared errors like unknown-project or storage failures instead of repeating one bullet per method; leave exhaustive error permutations to Phase 6), and every planned unit test belongs to one small task in `TASKS.md`. Do not design helpers, errors, or features for later milestones.

## Template

`MODULES/<component>.md`:

```
# <Component name>

Component: <Component name> in `ARCHITECTURE.md`

## MODULES

- <module name>: <one sentence>. Public.
- <module name>: <one sentence>. Private.

## PUBLIC INTERFACE

### <function name>

Signature: `<full typed signature>`
Serves: CON-<number> or SYS-<number>
Uses: CON-<number> (<what it requests>), or None
Does: <1 to 2 sentences>
Edge cases:

- <situation> -> <result>

Errors:

- <situation> -> <exact error matching the connection contract>

### <type name>

Fields:

- `<field>`: `<type>` - <meaning>

## OWNED DATA

### <data name>

<Schema in the project's type syntax and one sentence on what it holds.>

## UNIT TESTS

- <module name>: <behavior, edge case, or error>
```

Task format in `TASKS.md` under `TASK LIST`:

```
- [ ] T-<number>: <short imperative command>
  - Milestone: M<number>
  - Component: <Component name>
  - Unit tests: <module>: <behavior>; <module>: <behavior>
  - Done when: listed unit tests pass and all previously passing tests still pass
```

## Example

Good:

```
### mark_done

Signature: `mark_done(title: str) -> Task`
Serves: CON-1
Uses: CON-2 (load tasks, then save updated list)
Does: Finds the matching task, marks it done, saves the list, and returns it.
Edge cases:

- Empty title -> raises NoSuchTaskError

Errors:

- No task matches title -> raises NoSuchTaskError carrying the title
```

Bad:

- Untyped signature `mark_done(title)` or `Serves: none yet` (missing types or unused function).
- Calling `TaskStorage._read_file()` directly instead of using `CON-2` (breaks component boundary).

## Steps

1. Confirm Phase 4 (`TASKS.md` milestones) or the previous milestone is approved in `TASKS.md`.
2. Read the active milestone's `SYS` IDs and touched components in `TASKS.md`, plus their sections and connections in `ARCHITECTURE.md`.
3. For each touched component, create or update `MODULES/<component>.md` for this milestone only.
4. Break the milestone work into small ordered tasks in `TASKS.md` under `TASK LIST` (about one module and roughly 3 to 6 unit tests per task).
5. Self-check every updated `MODULES/<component>.md` and `TASK LIST` against the checklist below and fix any failures.
6. Run `module-design-reviewer` in a fresh session for each touched component with only the documents and this skill. Fix findings until it returns PASS. Do not re-review an already-passed component solely because task IDs shifted after another component changed.
7. Present the module designs and task list to the user and stop for approval. Once approved, update STATUS in `TASKS.md` to Phase 6 and commit.

## Checklist

1. Every `CON` (where this component is the answerer) and `SYS` item assigned to this component for the active milestone has at least one public function, and every `Serves` ID is valid and belongs to this milestone.
2. Every public function has a complete typed signature, `Serves`, `Uses`, `Does`, `Edge cases`, and `Errors` matching the connection contracts in `ARCHITECTURE.md`.
3. Every piece of data this component owns in `ARCHITECTURE.md` has a schema in `OWNED DATA`, and no schema belongs to another component.
4. The document stays strictly inside this one component and introduces no contract changes or undescribed user-visible behavior.
5. Every public function has at least one representative planned unit test for its main behavior, and each distinct edge-case or error category is covered by representative tests naming an existing module from `MODULES` (shared errors need not be repeated on every method).
6. Every planned unit test belongs to exactly one task in `TASK LIST`, and tasks are small and ordered so none depends on a later task.
