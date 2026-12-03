---
name: milestones
description: How to write and check Phase 4 (MILESTONES in TASKS.md). Use whenever TASKS.md says the current phase is Phase 4 (Milestones), or when planning or changing milestones in TASKS.md.
---

# Milestones (Phase 4)

## Purpose

Breaks the approved architecture and system design into ordered vertical milestones (`M1`, `M2`, ...) in `TASKS.md` so the system is built and verified one manageable slice at a time. Every milestone traces upward to `SYS` IDs in `SYSTEM.md` and components in `ARCHITECTURE.md`.

## Boundaries

Goes in:

- STATUS: current phase, current milestone, and approval dates.
- MILESTONES: ordered milestones (`M1`, `M2`, ...), each with a goal, the `SYS` IDs it delivers, the components it touches, and how we know the milestone works end to end.
- HANDOVER: short note on where the last session stopped and what comes next.
- TASK LIST: empty until Phase 5 (Module design) populates tasks for the active milestone.

Never goes in:

- Low-level function names or per-module coding tasks (those come in Phase 5).
- New `SYS` items or components not in `SYSTEM.md` and `ARCHITECTURE.md`.

## Complete enough

Complete enough means `M1` is a thin end-to-end walking skeleton that connects the core components and sets up the test runner, every `SYS` item in `SYSTEM.md` belongs to at least one milestone, milestones are ordered so each builds cleanly on earlier ones, and each milestone is small enough to design, test, and implement in one focused loop. Cross-cutting `SYS` items (such as composite views, role checks, or audit logs) may span multiple milestones as explicit slices (for example `SYS-5 (basic project view)` then `SYS-5 (with issues and board)`), where each milestone's `Done when` verifies its own slice and the final slice completes the full `SYS` check.

## Template

```
# Tasks

## STATUS

- Current phase: Phase 4 (Milestones)
- Active milestone: None
- Approvals:
  - Phase 0 (Brief): <YYYY-MM-DD>
  - Phase 1 (Requirements): <YYYY-MM-DD>
  - Phase 2 (System design): <YYYY-MM-DD>
  - Phase 3 (Architecture): <YYYY-MM-DD>

## MILESTONES

### M1: <Walking skeleton title>

- Goal: <smallest end-to-end slice proving the components connect and tests run>
- Delivers: SYS-<number>
- Components: <Component A>, <Component B>
- Done when: <observable end-to-end check and test runner passing>

### M2: <Next vertical slice>

- Goal: <what capability this milestone completes>
- Delivers: SYS-<number>, SYS-<number>
- Components: <Component A>, <Component B>
- Done when: <observable end-to-end check>

## HANDOVER

- Stopped at: <current state>
- Next step: <what to do next>

## TASK LIST

None yet. Populated during Phase 5 for the active milestone.
```

## Example

Good:

```
### M1: Walking skeleton (add and list one task)

- Goal: Connect Command Interface, Task Manager, and Task Storage end to end with automated tests running.
- Delivers: SYS-1, SYS-2
- Components: Command Interface, Task Manager, Task Storage
- Done when: Running `todo add "Buy milk"` then `todo list` prints "To do: Buy milk" and all test levels run and pass.

### M2: Mark tasks done and handle errors

- Goal: Complete task completion flow and missing-task error handling.
- Delivers: SYS-3, SYS-4
- Components: Command Interface, Task Manager, Task Storage
- Done when: Marking a task done updates the list, missing task prints an error with exit code 1, and all tests pass.
```

Bad:

- Splitting milestones horizontally like "M1: Build storage layer, M2: Build business logic, M3: Build CLI" (cannot verify anything end to end until the last milestone).
- Leaving some `SYS` IDs unassigned to any milestone.
- Merging many features into one giant milestone just to satisfy a cross-cutting `SYS` item's full check all at once.

## Steps

1. Confirm Phase 3 (`ARCHITECTURE.md`) is approved in `TASKS.md`.
2. Design `M1` as the thinnest vertical slice that wires the main components together end to end and establishes the test setup.
3. Group all remaining `SYS` IDs into small, vertical milestones ordered by dependency.
4. Write `TASKS.md` using the template above, keeping TASK LIST empty for Phase 5.
5. Self-check `TASKS.md` against the checklist below and fix any failures.
6. Run the `milestones-reviewer` subagent in a fresh session with only `SYSTEM.md`, `ARCHITECTURE.md`, `TASKS.md`, and this skill. Fix findings until it returns PASS.
7. Present `TASKS.md` to the user and stop for approval. Once approved, update STATUS to Phase 5 (M1) and commit.

## Checklist

1. Every `SYS` item in `SYSTEM.md` is delivered by at least one milestone, and every listed `SYS` ID and component name exists in `SYSTEM.md` and `ARCHITECTURE.md`.
2. `M1` is a thin end-to-end walking skeleton that proves core components connect and automated tests run.
3. Milestones are vertical slices (delivering observable system behavior), ordered so no milestone's `Done when` check depends on a later milestone; cross-cutting `SYS` items may be delivered in explicit incremental slices whose final milestone completes the full `SYS` check.
4. Each milestone is small enough to design, test, and build in one focused loop (avoid oversized catch-all milestones touching most of the system), and states a concrete Done when check.
5. `TASKS.md` has STATUS, MILESTONES, HANDOVER, and TASK LIST sections, with no premature low-level coding tasks yet.
