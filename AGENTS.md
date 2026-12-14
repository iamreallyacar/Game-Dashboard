# AGENTS.md

## Project
- **What:** Self-hosted local-network browser puzzle dashboard (Number Game, Block Game, Colour Game) built with TypeScript, Svelte, Node.js, and SQLite.
- **Play:** `./play`
- **Verify:** `./verify`
- **Diagrams:** `./generate_diagrams.py`
- **X-Ray:** `./xray`
- **Layout:** `apps/server/` & `apps/web/` (app), `packages/` (shared game engines & storage), `tests/` (`unit`, `components`, `integration`, `system`, `acceptance`), `REQUIREMENTS.md` (spec + Non-Goals), `DIAGRAMS/architecture.md` (generated diagrams).

## Engineering Rules
- **Challenge the premise:** Before starting non-trivial work, stress-test the premise; push back once if it looks flawed, unnecessary, or has a better path, then proceed if I confirm.
- **Scope:** Follow `REQUIREMENTS.md` (including Non-Goals). Never add unrequested features or behavior.
- **Verification:** Test only observable behavior and invariants, never internal implementation or internal mocks. Any solution that satisfies the behavior must pass the same tests. Whenever a slice touches timers, state machines, or concurrency/networking, add a deterministic-seed fuzz/chaos test exercising those invariants.
- **Test integrity:** Never weaken, skip, or delete an existing passing test to make code pass. If an existing test looks wrong, stop and escalate.
- **Root-cause fixes:** Reproduce bugs first, then fix the underlying cause, never the symptom. If the root cause sits outside current scope or design, stop and escalate instead of working around it.
- **Done gate:** Run the `Verify` command above and report actual output confirming exit `0` before declaring work done. If a missing tool or environment blocks verification, report `BLOCKED`, never `PASS`.

## Slice Workflow
- **One slice at a time:** Build only the single slice I pick—never implement multiple slices or all of `REQUIREMENTS.md` in one pass. Track completed items with `- [ ]` / `- [x]` in `REQUIREMENTS.md` (never check off partial items).
- **Adversarial verify:** Before handing a completed slice to me for playtesting (after delivered items are `[x]` and `Verify` exits `0`), follow `.agents/skills/adversarial-verify/SKILL.md`.
- **Commit gates:** When I approve updated `REQUIREMENTS.md`, commit and stop. When I approve a playtested slice, run the `Diagrams` command above, commit, and stop.
