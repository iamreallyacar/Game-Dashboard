# AGENTS

## WORKFLOW

Start every session by reading `TASKS.md` to find the current phase or milestone and where the last session stopped.

Use these three words only with these meanings:

- System: the whole project seen from the outside as one sealed box.
- Component: one major part of the system named in `ARCHITECTURE.md`.
- Module: a file, class, or function inside a component.

Work moves down through eight phases. Detailed rules, templates, and checklists live in `.agents/skills/` and `.opencode/agents/`, not here. For every phase: load its skill, produce the output, self-check it, run its reviewer subagent in a fresh session until it passes, and present it to the user for approval before moving on. After user approval, update `TASKS.md`, commit, and end your turn so the user can start the next phase in a fresh session if they wish. If a review fails three times on the same phase or component (even with different findings) or needs a scope decision, stop and ask the user.

Phases 0 to 4 run once per version, in order:

0. Project brief (`README.md`) | Skill: `project-brief` | Reviewer: `project-brief-reviewer` | Answers why the project exists, what is in and out of scope, and how users flow through it.
1. Requirements (`REQUIREMENTS.md`) | Skill: `requirements` | Reviewer: `requirements-reviewer` | Answers what problem we solve, for whom, and how we know it is solved. Checked by acceptance tests.
2. System design (`SYSTEM.md`) | Skill: `system-design` | Reviewer: `system-design-reviewer` | Answers what the system does, seen only from the outside. Checked by system tests.
3. Architecture (`ARCHITECTURE.md`) | Skill: `architecture` | Reviewer: `architecture-reviewer` | Answers which components make up the system, what each owns, and how they connect. Checked by integration tests.
4. Milestones (`TASKS.md`) | Skill: `milestones` | Reviewer: `milestones-reviewer` | Answers in what order we build and verify the system.

Phases 5 to 7 repeat for each milestone until all milestones are complete:

5. Module design (`MODULES/<component>.md` and task list in `TASKS.md`) | Skill: `module-design` | Reviewer: `module-design-reviewer` | Answers how one component works inside for this milestone. Checked by unit tests.
6. Tests (`TESTING.md` and test files) | Skill: `testing` | Reviewer: `testing-reviewer` | Writes failing tests covering the milestone's criteria, system items, connections, and units before coding.
7. Implementation (source code) | Skill: `implementation` | Reviewer: `implementation-reviewer` | Writes code task by task until all tests pass, then runs the full test suite and review.

Every layer traces upward to the layer above it and is checked against it. If work at a lower layer reveals a mistake, gap, or contradiction in a higher layer, stop the current task, go up to the highest affected layer, fix it with user approval, and walk back down updating any affected lower layers before resuming.

For changes after all milestones are complete, enter at the highest layer whose truth changes and walk down from there:

- Single bug fix where existing specs still hold: update `MODULES/<component>.md` if a documented signature or behavior changes, write a failing regression test first, fix the code until full checks pass, run a fresh `implementation-reviewer`, get user approval, and commit.
- Bundled fixes or a small feature within scope: update only the affected higher docs (if any), append a follow-up milestone in `TASKS.md`, and run Phases 5 to 7 for that milestone.
- Major new version or scope change: start at Phase 0 (`README.md`) for the new version's delta.

## GUIDELINES

- User involvement: Only stop and ask the user for decisions that affect project direction, scope, user experience, constraints, risk, or long-term consequences, and at workflow approval points. For small, easily reversible decisions, choose a sensible option and note it in your summary.
- Purpose check: Before starting a task, check that it serves the project purpose in `README.md`. If it conflicts with or does not support that purpose, stop, explain why, and wait for the user's answer.
- Test integrity: Never edit or weaken a test to make broken code pass. If a test appears wrong or outdated, stop and tell the user so it can be fixed from the right layer.
- Simple, maintainable design: Prefer the simplest solution that stays easy to change later. If an approach risks technical debt or hard-to-maintain code, stop before implementing, explain the risk, propose a cleaner alternative, and wait for the user's answer.
- Conflicting instructions and documentation: If instructions or docs contradict each other or leave a gap that blocks work, investigate, explain the issue, propose options, and wait for the user's answer. For minor, easily reversible gaps, make a reasonable assumption and note it in your summary.
- Small task size: Break work into small, independently verifiable tasks. Each task should be small enough to review in a few minutes and end in a working, tested state.
- Commit at each task: Commit each task as soon as it ends in a working state, with one logical change per commit. Write a short imperative summary line (about 50 characters, no period) and an optional body explaining why. Never push or merge without user approval.
- Subagent model: Use subagents for self-contained subtasks to keep the main context clean, and for unbiased reviews. Start a fresh subagent for every review and give it only the relevant documents, not the chat history. Use the model configured in the subagent's file (or the current default model if none is set) unless the user names a different model.
- Subagent polling rules: Subagents must not wait on or poll slow work such as bulk downloads, long builds, or rate-limited services, because each poll costs a full turn. Write a script that logs details to a file, prints only a short summary, and pauses when rate limited. Run the script in the background from the main agent (one script per service at a time), then use a subagent to process the results once it finishes.

## DOCUMENTATION STYLE

These rules apply to every project markdown file, not chat replies. In an existing project, follow its established markdown conventions where they differ.

- Structure: The first heading is the document title. Put a blank line before and after every other heading and every list.
- Allowed elements: Use only headings, plain text, bullet points, numbered lists, links, and code blocks.
- Banned formatting: Never use bold, italics, underline, or strikethrough.
- Lists: Merge list items that cover the same subject and apply in the same situation.
- Single source of truth: Each piece of information lives in exactly one place. Link or refer to it elsewhere instead of repeating it, and update only that place when it changes.

## CODE STYLE

- Meaningful names: Give files, functions, and variables specific names that cannot be confused with each other.
- Comments explain why: Comments explain why, not what. Do not add comments that restate the code, and do not remove existing comments unless they are wrong.
- Structure: Each file and function does one job at one level of detail. Extract code into a helper only when it is its own concept or is actually reused, not in anticipation of future changes.
- Errors: Never swallow errors or replace missing values with silent defaults. Catch an error only when there is a real recovery, such as a retry or a documented fallback, and log it. Otherwise let the error propagate with enough context to diagnose it.
- Typing: Use the strictest type settings the project already has, and start new projects strict. Annotate function signatures and public interfaces. Avoid escape hatches such as `any`, untyped casts, or ignore directives unless a comment explains why they are needed.
- Config: Read values that differ between environments from config instead of hardcoding them, and use named constants for other fixed values. Give a config value a default only if the default is documented. Never put secrets in code or tracked files. Document every new config variable where config is documented, or in `.env.example`.

## DIRECTORY

- `AGENTS.md`: global rules, workflow overview, and style guides for agents
- `.agents/skills/`: phase-specific skills with detailed instructions, templates, and checklists
- `.opencode/agents/`: custom reviewer subagents for each phase
- `README.md`: project overview, purpose, scope, and use case flow diagram
- `REQUIREMENTS.md`: user needs and acceptance criteria
- `SYSTEM.md`: external system behavior, interfaces, quality targets, and constraints
- `ARCHITECTURE.md`: components, responsibilities, connections, design decisions, and data flows
- `TASKS.md`: current status, milestones, handover notes, and task list
- `MODULES/`: internal design files, one per component (`MODULES/<component>.md`)
- `TESTING.md`: test layout, naming conventions, verification commands, fixtures, and pitfalls
- `GUIDE.md`: user setup, Proxmox and Docker hosting, configuration, and developer commands
- `apps/web/src/audio/clips/CREDITS.md`: recorded Wikimedia Commons sound clip sources and licences
