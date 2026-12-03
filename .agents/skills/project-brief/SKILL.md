---
name: project-brief
description: How to draft and check Phase 0 (README.md). Use when starting a new project from the user's goal, or when updating PURPOSE, SCOPE, or the use case flow diagram in README.md.
---

# Project brief (Phase 0)

## Purpose

Defines why the project exists, what is in scope and out of scope, and the main user journey in `README.md`. Every requirement in Phase 1 traces back to PURPOSE and SCOPE here.

## Boundaries

Goes in:

- OVERVIEW: one to three sentences saying what the project is.
- PURPOSE: the core problem the project solves and who it helps.
- SCOPE: what this version does (in scope) and explicitly does not do (out of scope).
- USE CASE FLOW: a simple mermaid flowchart showing how a user moves from start to finish through the main use cases.

Never goes in:

- Detailed acceptance criteria or edge cases (those belong in `REQUIREMENTS.md`).
- Tech stack details unless the user explicitly mandated them as a constraint.
- Internal components, APIs, or implementation plans.

## Complete enough

Complete enough means a reader can answer three questions without guessing: what problem does this solve, what is excluded from this version, and what are the main steps a user takes. Stop once those three are clear. Do not expand into feature details.

## Template

````
# <Project name>

## OVERVIEW

<1 to 3 sentences describing what the project is.>

## PURPOSE

<What problem this project solves and who it is for.>

## SCOPE

In scope:

- <High-level capability>

Out of scope:

- <Thing a reader might assume is included, but is not>

## USE CASE FLOW

```mermaid
flowchart TD
  A[User starts] --> B[Main action]
  B --> C[Expected outcome]
```
````

## Example

Good:

````
# Todo CLI

## OVERVIEW

A command-line tool for tracking personal tasks in one local list.

## PURPOSE

Helps individuals keep track of daily tasks from the terminal without accounts, sync servers, or a heavy app.

## SCOPE

In scope:

- Add, view, and mark tasks as done
- Save tasks locally between runs

Out of scope:

- Cloud sync, shared lists, or multiple users
- Due dates, reminders, or recurring tasks

## USE CASE FLOW

```mermaid
flowchart TD
  A[Open terminal] --> B[Add or view tasks]
  B --> C[Mark task as done]
  C --> D[List stays saved for next run]
```
````

Bad:

- Writing "Build a React + Postgres app with JWT auth" inside PURPOSE (technology, not user problem).
- Leaving Out of scope empty (invites scope creep in later phases).

## Steps

1. Read the user's goal. If the goal is too vague to state PURPOSE or SCOPE, ask only the minimum clarifying questions needed.
2. Draft `README.md` using the template above.
3. Initialize `TASKS.md` with STATUS set to Phase 0 (in progress).
4. Self-check `README.md` against the checklist below and fix any failures.
5. Run the `project-brief-reviewer` subagent in a fresh session with only `README.md` and this skill. Fix any findings until it returns PASS.
6. Present `README.md` to the user and stop for approval. Once approved, update STATUS in `TASKS.md` and commit.

## Checklist

1. `README.md` has all four sections: OVERVIEW, PURPOSE, SCOPE (with both In scope and Out of scope), and USE CASE FLOW.
2. PURPOSE clearly states the user problem without naming unnecessary technology or internal design.
3. SCOPE lists realistic out-of-scope items that a reader might otherwise assume are included.
4. USE CASE FLOW is valid mermaid syntax and matches every in-scope capability without adding out-of-scope features.
5. No detailed requirements, APIs, schemas, or component designs leaked into `README.md`.
