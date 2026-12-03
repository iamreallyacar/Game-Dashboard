---
name: architecture
description: How to write and check Phase 3 (ARCHITECTURE.md). Use whenever TASKS.md says the current phase is Phase 3 (Architecture), or when creating or editing ARCHITECTURE.md.
---

# Architecture (Phase 3)

## Purpose

Splits the system into components with clear responsibilities, defines who owns each piece of data and each decision, specifies the connections (`CON-1`, `CON-2`, ...) between components, and records key technology choices. Every component and connection traces upward to `SYS` IDs in `SYSTEM.md`.

## Boundaries

Goes in:

- STRUCTURE: a mermaid diagram of components and connections (with `CON` IDs), plus each connection's contract in plain words (what is sent, what comes back, what errors look like).
- DESIGN: technology choices with reasons and risks (if a choice is risky or unfamiliar, verify it with a small throwaway spike, record the result, and delete the spike).
- DATA FLOW: a step-by-step walkthrough for every `SYS` item that crosses more than one component.
- COMPONENTS: each component's single responsibility, `SYS` IDs implemented, data and decisions owned, connections used, and link to `MODULES/<component>.md`.

Never goes in:

- Function names, type signatures, algorithms, database column schemas, or internal file layouts (those belong in `MODULES/<component>.md`).
- Any behavior not defined in `SYSTEM.md` (if missing, go back up to Phase 2).

Litmus test: every item describes a component or a connection between components, and rewriting the inside of one component would not change anything in `ARCHITECTURE.md`.

## Complete enough

Complete enough means every `SYS` item is assigned to at least one component, every piece of data and decision has exactly one owning component, every multi-component `SYS` item has a walkthrough where no step is missing a connection or owner, and two developers could build each side of every connection from its contract without guessing. Start with the fewest components needed so each has one clear job.

## Template

````
# Architecture

## STRUCTURE

```mermaid
flowchart LR
  A[Component A] -->|CON-1| B[Component B]
```

### CON-<number>: <Caller> to <Answerer>

Used by: SYS-<number>
Sends: <what the caller passes, in plain words>
Returns: <what comes back, in plain words>
Error: <what a failure looks like to the caller>

## DESIGN

### <Topic or technology>

Choice: <what was picked>
Reason: <why>
Risk: none, or <what is unknown and spike result>

## DATA FLOW

### SYS-<number>: <short title>

1. <Component> receives <what> from outside.
2. <Component A> sends <what> to <Component B> through CON-<number>.
3. <Component B> returns <what> to <Component A> through CON-<number>.
4. <Component> sends <what> to outside.

## COMPONENTS

### <Component name>

Responsibility: <one sentence, one job>
Implements: SYS-<number>
Owns:

- Data: <what it keeps>
- Decisions: <what it decides>

Connections: CON-<number>
Module design: [MODULES/<component>.md](MODULES/<component>.md)
````

## Example

Good:

```
### Task Manager

Responsibility: Manages task state changes and task lookup rules.
Implements: SYS-1
Owns:

- Data: the in-memory task list during a command
- Decisions: how a title matches an existing task and when a task is missing

Connections: CON-1, CON-2
Module design: [MODULES/task-manager.md](MODULES/task-manager.md)
```

Bad:

- "Responsibility: Parses CLI args, saves JSON files, and manages tasks" (three jobs; split into components).
- Listing `mark_done(title: str) -> Task` or SQL column names in `ARCHITECTURE.md` (belongs in Module design).
- Two components both claiming to own the same data.

## Steps

1. Confirm Phase 2 (`SYSTEM.md`) is approved in `TASKS.md`.
2. Group `SYS` items into the fewest components needed so each component has one clear responsibility.
3. Assign every piece of data and every decision to exactly one component, and add a `CON` connection wherever one component needs another.
4. Record key tech choices in DESIGN. If a choice has real risk (new library, unfamiliar external service, tight quality target), run a throwaway spike, record the result, and delete the spike.
5. Write a step-by-step walkthrough in DATA FLOW for every `SYS` item that crosses more than one component.
6. Self-check `ARCHITECTURE.md` against the checklist below and fix any failures.
7. Run the `architecture-reviewer` subagent in a fresh session with only `SYSTEM.md`, `ARCHITECTURE.md`, and this skill. Fix findings until it returns PASS.
8. Present `ARCHITECTURE.md` to the user and stop for approval. Once approved, update STATUS in `TASKS.md` and commit.

## Checklist

1. Every `SYS` item in `SYSTEM.md` is implemented by at least one component, and every listed `SYS` ID exists (no invented behavior).
2. Every component has one clear responsibility, and every piece of data and every decision has exactly one owner.
3. Every `CON` ID is unique, matches the STRUCTURE mermaid diagram, and defines Used by, Sends, Returns, and Error.
4. There are no circular dependencies between components unless DESIGN explicitly justifies one.
5. Every multi-component `SYS` item has a DATA FLOW walkthrough where every step uses an existing component, owner, and connection.
6. Every item passes the litmus test (zero function names, signatures, column schemas, or internal file layouts) and risky tech choices have recorded spike results with no spike files left behind.
