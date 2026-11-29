# Tasks

## Milestones

Not written yet.

## Handover

The Number Game and the Block Game are finished. The Survivor Game was extracted into its own project during Phase 20, so this repository now has two games.

Phase 19 is done, and `AUDIT.md` has no open findings left. What the next session needs to know:

- The web app part of the maintainability audit only read the three play screens. A deeper pass over the rest of `apps/web/src` may find more.
- The play screens still have no component tests. The shared timed state helper is unit tested, but how each screen uses it is only checked by the type check and lint.
- The Number Game summary parser does not refuse unknown fields, while the Block Game and Survivor Game summaries do. It was left as it is in T-121, since changing it would change behaviour.
- The web app reads only two error codes by name: `save-gone` and `opened-elsewhere`, marked in the error code table of `API.md`.
- A small known nit: `runMigrations` registers `fold_player_id` with a `String()` conversion of its argument.
- Earlier audit results that were ruled out are listed under Ruled out in `AUDIT.md`, so they need not be reported again.

## Task list

The work plan for the project. Tasks are grouped into phases that build on each other. Each task lists the requirement IDs it covers from the `REQUIREMENTS/` folder. A task is done when its code is written, its tests pass, and any docs it affects are updated.

### Phase 1: Project Setup

- [x] T-01: Create the git repository with a `.gitignore` and an MIT `LICENSE` file. (PL-16)
- [x] T-02: Set up an npm workspace with three parts: `packages/number-game` for the game rules, `apps/server` for the server, and `apps/web` for the browser app. (PL-04)
- [x] T-03: Add a shared TypeScript config with the strictest checks turned on, including `strict`, `noUncheckedIndexedAccess`, and `exactOptionalPropertyTypes`.
- [x] T-04: Add ESLint with strict TypeScript rules, Prettier, and Vitest, and one command that runs type checks, lint, and tests for every part.
- [x] T-05: Write `ARCHITECTURE.md` describing the three parts, how a game plugs into the dashboard, and how a move travels from the browser to the server and back. (PL-04, PL-05, PL-06)
- [x] T-06: Add a `.env.example` with `HOST`, `PORT`, `DATA_DIR`, and `SAVE_SLOTS_PER_GAME`, and document each one in `GUIDE.md`. (PL-12, PL-13, PS-16)

### Phase 2: Number Game Rules

All rules live in `packages/number-game` as plain TypeScript with no browser or server code. The browser and the server both use this package.

- [x] T-07: Define the game state type: width, cells, score, stage, difficulty, Add Numbers and hint uses left, and the random number generator state. The state must turn into JSON and back without losing anything. Then remove `passWithNoTests` from `vitest.config.ts`, since tests now exist.
- [x] T-08: Add a seeded random number generator whose state is stored in the game state, so the browser and the server produce the same numbers. (NG-02, NG-17)
- [x] T-09: Create a new game for a given width and difficulty. (NG-01, NG-02, DF-01)
- [x] T-10: Check whether two numbers are a pair. (NG-05, NG-08)
- [x] T-11: Check line of sight in all four ways: horizontal, vertical, diagonal, and reading order. Include the 3 and 7 example from the rules as a test. (NG-09 to NG-13)
- [x] T-12: Apply a match: clear both cells, remove fully empty rows, and add points. (NG-06, NG-14, NG-15, NG-23)
- [x] T-13: Add Numbers: add the right amount of new numbers after the last number and count down the uses left. (NG-17, NG-18, NG-19)
- [x] T-14: Stage clear: add the bonus, move up a stage, fill a new board, and reset Add Numbers and hints. (NG-20, NG-21, DF-02)
- [x] T-15: Find a valid pair, which is used for hints, the stuck warning, and game over. (DF-03, NG-25, NG-26)
- [x] T-16: Define the three difficulty presets and the Easy starting board that is built to contain many pairs. (DF-01, DF-02)
- [x] T-17: Check that a stored game state is well formed, so a broken save is rejected with a clear error instead of being loaded.

### Phase 3: Server

The server is the source of truth. The browser sends moves, the server applies them with the rules package and saves the result.

- [x] T-18: Set up a Fastify server that reads its settings at startup, uses the default from `GUIDE.md` for any setting that is not set, and stops with a clear error if a value is invalid. Add a health check route. (PL-10, PL-12)
- [x] T-19: Create the SQLite tables for players, save slots, and high scores, with a migration step that runs at startup. Store the database file in `DATA_DIR`.
- [x] T-20: Add a game registry on the server, so each game registers its own routes and rules without changes to shared code. (PL-04, PL-05, PL-06)
- [x] T-21: Player routes: list player IDs and create a new one, rejecting duplicates. (PS-01, PS-02, PS-03)
- [x] T-22: Save slot routes: list slots, start a new game in an empty slot, load a slot, and delete a slot. (PS-04, PS-05, PS-06, PS-09, PS-10, PS-11, PS-17)
- [x] T-23: Move route: apply a match, Add Numbers, or hint to a saved game and save it right away. (PS-07)
- [x] T-24: Device lock: a save belongs to the device that opened it last, and moves from any other device are refused with a clear reason. (PS-18)
- [x] T-25: Game over: record the result in the high scores and empty the slot. (NG-27, PS-12, PS-13)
- [x] T-26: High score routes: top results filtered by difficulty, and each player's personal best per difficulty. (PS-14, PS-15)
- [x] T-27: Serve the built browser app from the same server, so only one port is needed. (PL-11)

### Phase 4: Browser App

- [x] T-28: Set up the Svelte app with page routing and a layout that works on phone portrait screens and laptops. Replace the placeholder `build` and `typecheck` scripts in `apps/web` with Vite and `svelte-check`, and add Svelte support to ESLint and Prettier. (PL-07, PL-08)
- [x] T-29: Dashboard page that lists games from a browser-side game registry, with a way back from every game. (PL-01, PL-02, PL-03, PL-05)
- [x] T-30: Player ID screen: pick an existing player ID or create a new one. (PS-01, PS-05)
- [x] T-31: Save slot list used by both New Game and Load Game, showing player ID, stage, score, width, difficulty, and last played time, with a delete option. (PS-04, PS-09, PS-17)
- [x] T-32: New game options screen for width and difficulty. (NG-01, DF-01, PS-05)
- [x] T-33: Board display with large tap targets and vertical scrolling. (NG-03, PL-09)
- [x] T-34: Selecting numbers, matching, and the shake or flash feedback for a wrong match. (NG-04 to NG-07)
- [x] T-35: Score, stage, Add Numbers uses, and hint button shown during play. (NG-16, NG-19, NG-22, NG-24, DF-03)
- [x] T-36: Stuck warning and game over screen with New Game and Dashboard options. (NG-25, NG-27)
- [x] T-37: Show a clear message when a save fails and keep retrying, and when the game was opened on another device. (PS-08, PS-18)
- [x] T-38: High score page with a difficulty filter. (PS-14, PS-15)

### Phase 5: Packaging and Release

- [x] T-39: Write a Dockerfile and a compose file that stores the database in a mounted folder so saves survive updates. (PL-15)
- [x] T-40: Write setup steps in `GUIDE.md` for running in a Proxmox VM or LXC container and opening the game from a phone. (PL-10, PL-11, PL-14)
- [ ] T-41: Playtest on a phone and a laptop, then tune the scoring values and difficulty presets. (NG-23, DF-01)

### Audit Follow-up

Findings from the first audit. Its file, `AUDIT.md`, was removed in T-92.

- [x] T-42: Version stored game states and summary details, share the server API schemas, move each game's contract into its rules package, test shared server code with a fake game, and split the documents per game. (audit findings A-01 to A-05, A-07 to A-10)
- [x] T-43: Load each game's play screen and new game options form only when they are first needed. (audit finding A-06)

### Phase 6: Playtest Improvements

- [x] T-44: Draw grid lines between every row and column of the board. (NG-29)
- [x] T-45: Add a shared sound player that makes short tones in the browser, and a mute button in the site header that is remembered on the device. (PL-18, PL-19)
- [x] T-46: Play the Number Game sounds for selecting, clearing a pair, removing a row, a wrong match, Add Numbers, hints, and clearing a stage. (NG-31, NG-32)
- [x] T-47: Show a burst on cleared cells and a floating points number after each match, turned down for reduced motion. (NG-30, PL-20)
- [x] T-48: Add Numbers only adds numbers that are still on the board, so a number cleared off completely stays gone until the next stage. (NG-17, NG-33)
- [x] T-49: Keep every pair group even: balance new stage boards, leave the last cell empty on odd sized boards, and make Add Numbers even out odd groups. (NG-02, NG-17, NG-34)

### Phase 7: Block Game

The second game. Its requirements are in `REQUIREMENTS/block-game/rules.md`.

- [x] T-50: Move the seeded random number generator into the shared `packages/seeded-random` package so every game's rules package can use it.
- [x] T-51: Write the Block Game requirements. (BG-01 to BG-21)
- [x] T-52: Rules package `packages/block-game`: board, shape catalogue with weights, placing, line clearing, slot refill, scoring with streaks, game over, summary, and stored state checks. (BG-01, BG-02, BG-04 to BG-06, BG-08 to BG-15, BG-19)
- [x] T-53: Server module that registers the Block Game with its new game options and move schemas. (BG-01, BG-05, BG-21)
- [x] T-54: Browser module: dashboard entry, board size form, play screen with drag and drop, landing preview, score and streak, clear effects, sounds, and the game over screen. (BG-03, BG-07, BG-16 to BG-18, BG-20, BG-21)
- [ ] T-55: Playtest the Block Game on a phone and a laptop, then tune the shape weights and scoring values. (BG-10, BG-14)

### Phase 8: Fixes

- [x] T-56: Give every save its own save id and put it in the play page link, so an old link or an open tab for an ended or deleted game cannot open or change a newer game in the same slot, or move its device lock. Old links without a save id open no game. (PS-19, PS-20, PS-21)

### Phase 9: Disk Game

The third game. It was removed again in Phase 16, together with its requirements file.

- [x] T-57: Write the Disk Game requirements. (DK-01 to DK-23)
- [x] T-58: Rules package `packages/disk-game`: layouts, random layout with the reroll rule, fewest moves to the closest peg, moves, undo, hints, stage clear, move budget, scoring, game over, summary, and stored state checks. (DK-01, DK-02, DK-04 to DK-08, DK-10 to DK-17, DK-19, DK-21)
- [x] T-59: Server module that registers the Disk Game with its new game options and move schemas. (DK-04, DK-08, DK-12, DK-13, DK-21)
- [x] T-60: Browser module: dashboard entry, starting disk count form, play screen with tap to pick up and drop, refused drop feedback, undo and hint buttons, score and moves left, stage clear effect, sounds, and the game over screen. (DK-03, DK-09, DK-10, DK-14, DK-18, DK-20, DK-22, DK-23)
- [x] T-61: Playtest the Disk Game on a phone and a laptop, then tune the reroll rule, the move budget factor, the hint cost, and the scoring values. Dropped, because the Disk Game was removed in T-89. (DK-07, DK-13, DK-16, DK-17, OQ-20)

### Close-out

The project was closed on 2026-11-11 after it was deployed and used on a home server. The playtest and tuning tasks T-41 and T-55 stay unticked, because no tuning pass was made. The scoring values, difficulty presets, and shape weights are kept as shipped.

### Phase 10: Polishing

Small improvements made after the close-out.

- [x] T-62: Cut the clicks needed to start playing. Replace the game menu, New Game, Load Game, and High Scores pages with one game page that shows the leaderboard and the save slots. An empty slot starts a new game and a used slot continues its game. (PS-04, PS-09, PS-14, PS-22)

### Phase 11: Number Generation

Replaces the random starting board and the random Add Numbers with generators that shape how hard the game is.

- [x] T-63: Add the shared board helpers the generators need: list every pair with line of sight, find the numbers a cell sees looking backward, and clear a pair with row removal but without scoring. (NG-09, NG-10, NG-11, NG-12, NG-14)
- [x] T-64: Add Numbers aims each new number at a number it will see, tries several sets, and keeps the set that clears the most in a played-ahead check. (NG-17, NG-33, NG-34, NG-36, DF-05)
- [x] T-65: Build each starting board from a planned solution, so it can always be cleared and starts with the count of pairs its difficulty asks for. (NG-02, NG-34, NG-35, DF-04)
- [x] T-66: Measure the generators with simulated play on every width and preset, and tune the preset values and `difficulty.md` to match. (DF-04, DF-05)
- [x] T-67: Review the number generation work with a fresh reviewer and fix what it finds.
- [x] T-68: Remove board widths 11 and 12 so the board is always 10 wide: drop the width option, the width in the game state and summary, and delete the saves and high scores made on the removed widths. (NG-01, NG-02, PS-05, PS-09)

### Phase 12: Block Game Challenge

Makes the Block Game harder without ever dealing a hand that cannot be placed. The tasks are done in order, and `npm run check` passes after each one.

- [x] T-69: Rewrite the Block Game requirements for one board size, hands of 3, the weight ramp, fair hands, and the new shapes. (BG-01, BG-04, BG-08 to BG-10, BG-13, BG-19, BG-21 to BG-23)
- [x] T-70: Delete every Block Game save and high score with a database migration, so no old format or old result is left. (OQ-23)
- [x] T-71: Make the board always 10 x 10: drop the size option, the size in the game state and summary, and the size high score categories, and use one category. (BG-01, BG-21)
- [x] T-72: Add the 4 and 5 cell lines, the 4 x 4 square, the big T, and the U shape to the catalogue, and make the slots and the drag show shapes up to 5 cells long. (BG-08, BG-09)
- [x] T-73: Deal hands of 3: a slot empties when its shape is placed, a new hand comes when all 3 are empty, a move on an empty slot is refused, and the game ends when no shape left in the hand fits. (BG-04, BG-05, BG-13, BG-19)
- [x] T-74: Give every shape a starting and a late weight, and move the deal weights from one to the other over the first 200 placements. (BG-09, BG-10)
- [x] T-75: Only deal fair hands: check that all 3 shapes can be placed in some order, pick a new hand up to 30 times, and fall back to 3 single cells. (BG-22, BG-23)
- [x] T-76: Review the Block Game challenge work with a fresh reviewer, measure it with simulated play, and fix what is found. (OQ-24)

### Phase 13: Sound Upgrade

Replaces the plain tones with recorded clips.

- [x] T-77: Let the shared sound player play audio clips as well as tones, and add licensed clips with a credits file: a cheer when the Number Game clears a pair, a different cheer when the Block Game clears a line, and a random funny exclamation on game over in every game. (PL-18, NG-31, BG-18, DK-22)

### Phase 14: Number Game Tightening

Makes the starting boards less generous and takes Add Numbers out of the difficulty presets.

- [x] T-78: Start each board with fewer pairs with line of sight: 5 or 6 on Easy, 3 or 4 on Normal, and 1 or 2 on Hard. The board must still be clearable, and clearing pairs must still reveal new ones. (NG-35, DF-04)
- [x] T-79: Make Add Numbers work the same on every preset, with one aim chance and one count of sets tried. Only the count of uses per stage differs between presets. (NG-36, DF-02, DF-05)
- [x] T-80: Measure the new values with simulated play on every preset, and update `difficulty.md` and the open questions to match. (DF-04, DF-05, OQ-21)

### Phase 15: Wider Cheers and Groans

Gives stage clears a Chinese cheer instead of plain bells, and widens the pools of cheers and game over groans.

- [x] T-81: Write `manifest.md` for the 7 Hokkien cheers from the raw titles and the Commons licence data. Leave out any clip whose source or licence cannot be confirmed.
- [x] T-82: Add the game over groans to the shared game over pool and to `CREDITS.md`. Leave out `game-over-diao-tone1-cmn.mp3`, which is the word 刁 and not the 屌 that was asked for. No free recording of "wo cao" exists, so `game-over-woqu-cmn.mp3` (我去) stands in for it. (NG-31, BG-18, DK-22)
- [x] T-83: Play a cheer picked at random over the bells when a stage is cleared in the Number Game and the Disk Game, and pick the Block Game line clear cheer at random from a wider pool that keeps "wan sui". Update NG-31, DK-22, and BG-18, the sound tests, and `CREDITS.md` to match. (NG-31, DK-22, BG-18)
- [x] T-84: Collect a small set of Mandarin and Cantonese cheers and add them to the cheer pool: 厉害, 恭喜, 棒, 恭喜發財, and 正. No free recording was found for 旺, 好嘢, or a Hokkien 興 "heng". (NG-31, DK-22, BG-18)
- [ ] T-85: Ask the owner to listen to every new clip in the running app, and remove any that sound wrong, with the joined phrases and the stretched "diu" checked first. This includes the 29 clips from T-115, with the rude 垃圾 checked first. Also check the Mandarin "fan shu" from T-117; the whole-word Hokkien "han-chî" by Haku4065 (CC0) is the fallback if it sounds wrong.
- [x] T-86: Make a cleared pair in the Number Game play from the shared cheer pool, and move the three "huat" clips into that pool, so every game draws its cheers from one pool and its groans from the other. (NG-31)
- [x] T-87: Show the Chinese words of the cheer beside the points that float up when a pair, lines, or a stage is cleared, in every game. (PL-18)
- [x] T-88: Make the cheer words larger than the points and keep them in view for about 2 seconds. Drop the Number Game row removed ring, and play the game over sound alone when a move ends the game. (PL-18, NG-31)
- [x] T-116: Replace the Number Game wrong match buzzer with a Cantonese "faan syu" (番薯). Commons has no Cantonese recording of the whole word, so 番 and the 薯 of 薯仔 come from two speakers, with 薯 pitched up to match. (NG-31)
- [x] T-117: Replace the two-speaker "faan syu" with a Mandarin "fan shu" read by one speaker, since the pitched-up 薯 recording was too hissy and the two voices did not blend. (NG-31)
- [x] T-115: Add 18 cheers (12 Cantonese, 4 Mandarin, 2 Hokkien) and 11 groans (7 Cantonese, 4 Mandarin) to the pools, favouring two word phrases, and credit them in `CREDITS.md`. Commons has only two longer blessings, 新年快樂 and 一帆風順, both Cantonese, and no usable Hokkien groan. (NG-31, BG-18)

### Phase 16: Disk Game Removal and Cleanup

Removes the third game to make room for a real time multiplayer game, and clears out code that was copied between the two games that stay.

- [x] T-89: Remove the Disk Game: its rules package, server module, browser module, requirements, tests, and every mention in the documents. Delete its saves and high scores with a database migration. (OQ-20)
- [x] T-90: Share the code that was copied between the Number Game and the Block Game in the browser: the game over panel, the status bar, the points and cheer words that float up, the bell tones, and the board position type. (PL-18, PL-20)
- [x] T-91: Share the stored value checks and the stored format upgrade type through the new `packages/stored-values` package, trim each package index to what the apps use, and remove code that nothing uses.
- [x] T-92: Remove `AUDIT.md`. Its open findings that still hold are the tasks in `REQUIREMENTS/BACKLOG.md`. Rename the server names it found confusing, and let the test server take the games it offers.

### Phase 17: Survivor Game Version 1

Adds the first room game. The rules are in `REQUIREMENTS/survivor-game/`. The game was later extracted in Phase 20, so that folder and its code are no longer in this repository.

- [x] T-98: Describe room games in `ARCHITECTURE.md`: the second game interface on the server and in the browser, rooms, the WebSocket connection, and how a step travels. (PL-21, PL-22, SG-58 to SG-60)
- [x] T-99: Create `packages/survivor-game` with the run state type, the player input type, and the balance file that holds every value of `balance.md`. Register it in the workspace list and the `Dockerfile`. (SB-01 to SB-11)
- [x] T-100: Step function part 1: player movement and the rope. (SG-10 to SG-18)
- [x] T-101: Step function part 2: the basic shot and its bullets. (SG-20 to SG-24)
- [x] T-102: Step function part 3: enemies appearing, walking, touching, being beaten, and being removed, with the limit on enemies alive. (SG-25 to SG-33)
- [x] T-103: Step function part 4: experience, levels, offers, upgrades and their limits, and the end of a run. (SG-34 to SG-43, SG-48)
- [x] T-104: Server: the room game interface in the game registry, and routes to list, create, join, and start rooms, with the setting for runs in progress. (PL-21, SG-04 to SG-09)
- [x] T-105: Server: the WebSocket connection, the loop that steps each run and reports its state, dropped players, rejoining, and the empty run time. (PL-22, SG-44 to SG-47, SG-58 to SG-60)
- [x] T-106: Server: high scores that name several players, with a database migration, and the result of a run. (PS-23, SG-49)
- [x] T-107: Browser: the room game interface in the browser game registry, and the game page with the leaderboard, the room list, and the waiting room. (PS-24, SG-05 to SG-07, SG-45)
- [x] T-108: Browser: the canvas play screen with the view, the two layouts, and the rope. (SG-19, SG-51 to SG-53)
- [x] T-109: Browser: the joystick and the keys, sent to the server as a direction. (SG-54)
- [x] T-110: Browser: the offer cards, the status display, the lost connection notice, and the game over panel. (SG-50, SG-55 to SG-57)
- [x] T-111: Add the Survivor Game to `README.md` and to the project overview in `CLAUDE.md`, and document the new setting. (SG-09)
- [ ] T-112: Playtest solo and with several phones, then tune the values in `balance.md`. (OQ-28)

### Phase 18: Add Numbers Rescue

Makes Add Numbers help a player who is left with a few numbers that cannot see each other.

- [x] T-113: Add at least one row of numbers on every press, and on a small board keep a set of new numbers that a search can clear completely. Remove the played-ahead check, which the search replaces. (NG-17, NG-36, DF-05, OQ-21)
- [ ] T-114: Playtest Add Numbers on a small board on each preset, then tune the small board limit and the count of sets tried. (DF-05, OQ-21)

### Phase 19: Second Audit Follow-up

Findings from the requirement, test, bug, and maintainability audits of 2026-11-19, recorded in `AUDIT.md`.

- [x] T-118: Audit the requirements for conflicts, the tests for correctness, and the code for bugs and maintainability, then fix the requirement conflicts, weak tests, and bugs. (audit findings B-1 to B-6, R-1 to R-6, T-1 to T-16, Q-1)
- [x] T-119: List every error code the server sends in `API.md`. (audit finding M-2)
- [x] T-120: Share the random seed range between the save slot and room routes. (audit finding M-3)
- [x] T-121: Move the check that refuses unknown fields into `stored-values` and use it in the five parsers. (audit finding M-4)
- [x] T-122: Give the board grid line width and the effect times one source each, shared with the CSS that must match them. (audit finding M-5)
- [x] T-123: Share the timed message and timed effect code of the three play screens. (audit finding M-1)

### Phase 20: Extract the Survivor Game

Moves the room game out of the dashboard so it can run as its own project.

- [x] T-124: Create the separate Survivor Game project with its rules package, room code, play screen, and requirements.
- [x] T-125: Give the separate project its own database, its own settings, and port 3001, with no game selection.
- [x] T-126: Remove the Survivor Game and the room-game code from the dashboard, and delete its rows with a database migration.
- [x] T-127: Update the dashboard requirements and documentation for two saved games.
