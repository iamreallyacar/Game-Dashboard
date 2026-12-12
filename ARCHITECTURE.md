# Architecture

## STRUCTURE

```mermaid
flowchart LR
  Web[Web App]
  Server[Game Server]
  Number[Number Game Rules]
  Block[Block Game Rules]
  Colour[Colour Game Rules]
  Contract[API Contract]
  Stored[Stored Value Checks]
  Random[Seeded Random]
  Release[Release Package]

  Web -->|CON-1| Server
  Web -->|CON-2| Number
  Web -->|CON-3| Block
  Web -->|CON-14| Colour
  Web -->|CON-4| Contract
  Server -->|CON-5| Number
  Server -->|CON-6| Block
  Server -->|CON-15| Colour
  Server -->|CON-7| Contract
  Number -->|CON-8| Stored
  Block -->|CON-9| Stored
  Colour -->|CON-16| Stored
  Number -->|CON-10| Random
  Block -->|CON-11| Random
  Colour -->|CON-17| Random
  Release -->|CON-12| Server
  Release -->|CON-13| Web
```

The diagram shows the nine components and the seventeen connections between them. The eight npm workspaces are the seeded random library, the stored value checks, the shared API contract, the three game rule packages, the server, and the browser app. The release package is a set of build and deployment artifacts, not a workspace, and it adds no code to the running system.

Dependencies point one way. The web app uses the server, the game rules, and the API contract. The server uses the game rules and the API contract. Each game rule package uses the stored value checks and the seeded random library. The release package builds both apps and starts the server.

The server serves the built web app from the same address that carries the API. This is a delivery relationship, not a code dependency: neither app imports the other, and the build produces both artifacts before the server starts. The single HTTP connection CON-1 carries both API exchanges and page delivery, so the diagram stays acyclic.

## CONNECTIONS

### CON-1: Web App to Game Server

Used by: SYS-1, SYS-2, SYS-3, SYS-4, SYS-5, SYS-6, SYS-7, SYS-8, SYS-9, SYS-25, SYS-26, SYS-27, SYS-28, SYS-29, SYS-30, SYS-31, SYS-36, SYS-41, SYS-42, SYS-43, SYS-44, SYS-45

Sends: one same-origin HTTP exchange. An API request carries the page action, game, slot, save identifier, player, game options, move (including an action move such as Add Numbers, a hint, or Reshuffle, or a Colour Game pop), move number, device identity, or query filter that the action needs. A page request carries only the page address.

Returns: for an API request, the JSON answer for that action, including players, slots, an opened save, a move outcome, a result, or a ranked list. For a page request, the browser app entry page.

Error: a missing browser build gives a page not found response and a server warning. A network failure reaches the web app as a failed request and enters its retry or notice path. An API failure returns a status, a machine-readable error code, and a readable message. Unexpected failures expose details only in the server log.

### CON-2: Web App to Number Game Rules

Used by: SYS-3, SYS-4, SYS-5, SYS-8, SYS-9, SYS-10, SYS-11, SYS-12, SYS-13, SYS-14, SYS-15, SYS-41

Sends: a Number Game state, a chosen difficulty, a selected pair, or a move, including an action move such as Add Numbers, a hint, or Reshuffle.

Returns: a new state and the move outcome, the legal pair or refusal reason, the stage or game over state, the game's high score category identifiers, or the summary details for display.

Error: a move that breaks the rules returns a refusal with a reason and leaves the state unchanged. An impossible call, such as asking for a summary of a malformed state, is an error rather than a silent result.

### CON-3: Web App to Block Game Rules

Used by: SYS-3, SYS-4, SYS-5, SYS-8, SYS-9, SYS-17, SYS-18, SYS-19, SYS-20, SYS-21, SYS-22

Sends: a Block Game state, a shape slot and destination, or a move.

Returns: a new state and the move outcome, a fit or line-clear preview, the shape description for drawing, the game's high score category identifier, or the summary details for display.

Error: a placement that breaks the rules returns a refusal with a reason and leaves the state unchanged. An impossible call, such as asking which lines a shape clears where it does not fit, is an error.

### CON-4: Web App to API Contract

Used by: SYS-2, SYS-25, SYS-26, SYS-27, SYS-28, SYS-29, SYS-30, SYS-41, SYS-42, SYS-43, SYS-44, SYS-45

Sends: an outgoing request value, an incoming answer value, an error body, or a route identifier.

Returns: the same value with its shared type and a check result.

Error: a value that does not match the contract is reported to the calling page. The web app uses the report to reject a bad answer or to avoid sending a bad request.

### CON-5: Game Server to Number Game Rules

Used by: SYS-3, SYS-4, SYS-5, SYS-8, SYS-9, SYS-15, SYS-28, SYS-29, SYS-30, SYS-41

Sends: new game options and a seed, a stored Number Game state and its format version, a move and its move number (including an action move such as Add Numbers, a hint, or Reshuffle), or stored summary details and their format version.

Returns: a new state and its format version, the applied or refused move outcome, the game over result, the summary for a slot or score, the game's high score category identifiers, or a verdict that the stored value is readable or broken.

Error: a stored format that is too new or fails the game check is reported as broken. A well-formed move that breaks the rules returns a refusal with a reason.

### CON-6: Game Server to Block Game Rules

Used by: SYS-3, SYS-4, SYS-5, SYS-8, SYS-9, SYS-22, SYS-28, SYS-29, SYS-30

Sends: new game options and a seed, a stored Block Game state and its format version, a move and its move number, or stored summary details and their format version.

Returns: a new state and its format version, the applied or refused move outcome, the game over result, the summary for a slot or score, the game's high score category identifiers, or a verdict that the stored value is readable or broken.

Error: a stored format that is too new or fails the game check is reported as broken. A well-formed move that breaks the rules returns a refusal with a reason.

### CON-7: Game Server to API Contract

Used by: SYS-2, SYS-3, SYS-5, SYS-6, SYS-7, SYS-8, SYS-9, SYS-26, SYS-27, SYS-28, SYS-29, SYS-30, SYS-41, SYS-42, SYS-43, SYS-44, SYS-45

Sends: an incoming request or an outgoing answer value.

Returns: the checked value with its shared type, or a failure that names the part that does not match.

Error: a request that fails the check becomes a request error before any game or storage work starts. An answer that fails the check is a programming error and is never sent.

### CON-8: Number Game Rules to Stored Value Checks

Used by: SYS-8, SYS-28, SYS-29, SYS-30

Sends: a stored object, the fields the Number Game expects, and the whole-number limits for those fields.

Returns: which expected fields are present, which are missing, which values are not whole numbers, and whether the object has an unknown field.

Error: none. A bad stored value is reported as a result and never thrown.

### CON-9: Block Game Rules to Stored Value Checks

Used by: SYS-8, SYS-28, SYS-29, SYS-30

Sends: a stored object, the fields the Block Game expects, and the whole-number limits for those fields.

Returns: which expected fields are present, which are missing, which values are not whole numbers, and whether the object has an unknown field.

Error: none. A bad stored value is reported as a result and never thrown.

### CON-10: Number Game Rules to Seeded Random

Used by: SYS-4, SYS-10, SYS-13, SYS-14, SYS-15, SYS-41

Sends: a generator state and a draw request, such as a fraction in a range or a weighted choice from a list.

Returns: the drawn value and the next generator state.

Error: an invalid seed, range, or empty list is an error rather than a silent value.

### CON-11: Block Game Rules to Seeded Random

Used by: SYS-4, SYS-17, SYS-19, SYS-21

Sends: a generator state and a draw request, such as a weighted shape choice.

Returns: the drawn value and the next generator state.

Error: an invalid seed, range, or empty list is an error rather than a silent value.

### CON-12: Release Package to Game Server

Used by: SYS-27, SYS-34, SYS-37

Sends: the built server, the container settings for address, port, data folder, and slot count, and the host data folder mounted into the container.

Returns: a running server and its health answer.

Error: an invalid setting or an unwritable data folder stops startup with a message naming the cause. A failed health probe marks the container unhealthy.

### CON-13: Release Package to Web App

Used by: SYS-34, SYS-37

Sends: a production build request and the release contents.

Returns: the built browser assets that enter the same release image as the server.

Error: a failed build stops the release before an image is produced.

### CON-14: Web App to Colour Game Rules

Used by: SYS-3, SYS-4, SYS-5, SYS-8, SYS-9, SYS-42, SYS-43, SYS-44, SYS-45

Sends: a Colour Game state, a chosen difficulty, a selected tile or group, or a move.

Returns: a new state and the move outcome, the highlighted group and its points preview or a refusal reason, the game over state, the game's high score category identifiers, or the summary details for display.

Error: a move that breaks the rules returns a refusal with a reason and leaves the state unchanged. An impossible call, such as asking for a summary of a malformed state, is an error rather than a silent result.

### CON-15: Game Server to Colour Game Rules

Used by: SYS-3, SYS-4, SYS-5, SYS-8, SYS-9, SYS-28, SYS-29, SYS-30, SYS-42, SYS-43, SYS-44, SYS-45

Sends: new game options and a seed, a stored Colour Game state and its format version, a move and its move number, or stored summary details and their format version.

Returns: a new state and its format version, the applied or refused move outcome, the game over result, the summary for a slot or score, the game's high score category identifiers, or a verdict that the stored value is readable or broken.

Error: a stored format that is too new or fails the game check is reported as broken. A well-formed move that breaks the rules returns a refusal with a reason.

### CON-16: Colour Game Rules to Stored Value Checks

Used by: SYS-8, SYS-9, SYS-28, SYS-29, SYS-30

Sends: a stored object, the fields the Colour Game expects, and the whole-number limits for those fields.

Returns: which expected fields are present, which are missing, which values are not whole numbers, and whether the object has an unknown field.

Error: none. A bad stored value is reported as a result and never thrown.

### CON-17: Colour Game Rules to Seeded Random

Used by: SYS-4, SYS-42

Sends: a generator state and a draw request, such as a starting board colour choice.

Returns: the drawn value and the next generator state.

Error: an invalid seed, range, or empty list is an error rather than a silent value.

## DESIGN

### Workspace and component boundaries

Choice: Keep all seven existing npm workspaces, add one Colour Game Rules workspace, and map them to nine components: the browser app, the server, the three game rule packages, the API contract, the stored value checks, the seeded random library, and the release package. No existing workspace is removed or merged.

Reason: This is a brownfield migration. Keeping the existing workspace boundaries preserves the existing build order, dependency direction, package contracts, and database code instead of forcing a structural rewrite, and the new rules workspace follows the same boundary as the other two.

Risk: none. The existing workspace split already builds, and the new rules workspace adds no new build or dependency direction.

### Symmetric shared pure-rules package for the Colour Game

Choice: The Colour Game rules live in their own workspace with the same shape as the Number and Block rule packages: pure game state and move rules shared by the browser and the server, with no storage, HTTP, or rendering. The browser uses them for immediate feedback; the server uses them as the authority.

Reason: All three games need one rule source that both sides run identically, and matching the existing package boundary keeps the build order, the saved-game registration, and the stored-format checks the same for every game.

Risk: none. The new package copies an established boundary and introduces no new dependency direction.

### Server-authoritative saved games

Choice: The web app applies a move immediately with the game rules so the screen responds at once. It sends the move, not the new state, to the server. The server checks the save, the device lock, and the move order, applies the same move with the same rules, and stores the canonical state. The server chooses the seed when a game starts.

Reason: A changed browser cannot save an impossible board or a fake score, and any device can continue the same game because the server holds the only authoritative copy.

Risk: none. This is the existing game model and every current game runs it.

### Single-origin HTTP delivery

Choice: One Fastify address serves both the API and the built browser app. A GET outside the API returns the browser entry page so a direct load or refresh works. An unknown API path returns a JSON error. A missing browser build logs a warning and leaves the API running alone.

Reason: One published port, no cross-origin setup, and a simple reverse-proxy-free home deployment.

Risk: none.

### Shared API contract

Choice: The request, answer, error, and route identifier shapes live in one shared TypeBox contract. The server validates incoming requests and types outgoing answers with it. The web app checks every answer and route identifier before use.

Reason: The two sides cannot drift apart, and a shape change fails at build time instead of at runtime.

Risk: none.

### Browser interface

Choice: The browser app uses Svelte with Vite. It is built for phone portrait screens first, works with touch, mouse, keyboard, and assistive technology, loads a game's options form and play screen only when first needed, and keeps page routing in the browser.

Reason: The existing app already uses this stack, and it keeps the dashboard small while meeting the input and viewport requirements.

Risk: none.

### SQLite persistence and migrations

Choice: Keep the existing SQLite storage built into Node.js, the existing database file in the data folder, the existing tables, and the existing migration history. Schema changes are append-only migrations; no table is dropped, renamed, or rewritten for this migration.

Reason: Existing players, saves, and high scores must survive with zero database breakage. The built-in SQLite needs no native package and matches the Node.js 24 host requirement.

Risk: none. The existing migration path already upgrades older database versions, and this architecture adds no destructive schema change.

### Versioned stored formats

Choice: Each game owns the format version of its stored game states and high score summary details. On read, the server asks the owning game to upgrade the stored value to the version the game knows and to check it. The game owns the upgrade chain and the readable-or-broken verdict; the server owns how it responds to a broken value. A shipped upgrade is never edited; a new one is appended. Adding Reshuffle to a save written by an earlier version is an appended upgrade that gives the save one Reshuffle use while its board, score, stage, Add Numbers uses, and hints stay unchanged.

Reason: Old saves and old results keep working after a format change, including a save written before a new action existed, while a damaged or too-new record is isolated instead of crashing a page.

Risk: none. All three game packages already own their upgrade lists and stored value checks.

### Unified saved-game registration

Choice: Both the server and the browser register the same saved games through one saved-game contract. Every game is played by one player in one save slot, one move at a time, through the same slot, move, and result paths. There is no separate room-game registry, room transport, or room result path.

Reason: The Survivor Game moved to its own project. All three games are saved single-player games, so a second game model would add code and decisions that nothing uses.

Risk: none. The current registry already serves all three games.

### Single-player result shape

Choice: At the application boundary, one high score result names exactly one player. A legacy stored result that names several players is still read, using its first stored player, and is never rewritten or deleted.

Reason: All three current games finish with one player, and old stored results must remain readable without a database change.

Risk: none. Legacy multi-player records stay in place, and the server applies the first-player reading rule described in SYS-30.

### Deterministic randomness

Choice: Each game carries its seeded generator state inside its game state. The server picks the seed when a game starts, and both the browser and the server draw from the same library with the same state.

Reason: The browser and server produce the same board, hand, or colour board for the same state, a save continues with the same upcoming values on another device, and the rules package has no hidden randomness.

Risk: none.

### Round-scoped Number Game reshuffle

Choice: The Number Game rules own the one Reshuffle use for a whole game inside the Number Game state, separate from the Add Numbers uses and hints that a stage clear restores. The browser and the server apply the same reshuffle move. The arrangement is drawn from the game's seeded generator, keeps the digit counts, fills the board from the first cell in reading order, and places the number of line-of-sight pairs that the rules require for the remaining digits.

Reason: The one-use round limit must survive stage changes, device changes, and a page reload, and both copies of the game must produce the same board from the same save.

Risk: none. The rules package already owns the board, the action uses, and the generator state, and the existing save and move paths carry the new action without a new route.

### Device identity and save lock

Choice: The browser creates a random device identity and keeps it in local storage. The server records which device most recently opened each save. Opening a save moves the lock; listing slots does not. A move from any other device is refused before the move is applied.

Reason: This gives device handover without accounts or passwords and stops two devices from overwriting each other.

Risk: none.

### Sound and motion

Choice: The browser plays short synthesized tones and licensed recorded clips through one shared player. Cheers come from one pool and game over sounds from another. The mute choice stays on the device. Reduced motion follows the device setting and leaves the result visible without moving effects.

Reason: The requirements call for shared, credited sound and a device-local mute, and sound must never change the game state.

Risk: none. The clips and their credits already ship with the browser app.

### Release and hosting

Choice: A two-stage Docker image builds the workspaces and keeps only the runtime files, runs as an unprivileged user, publishes one host port, mounts the host data folder, and probes health every 30 seconds. The same server also runs directly on Node.js 24.

Reason: The household host can choose the packaged route or a direct install, and the data folder survives rebuilds.

Risk: none.

### Licence and secret hygiene

Choice: The release carries the MIT licence, and tracked files contain no passwords, secret keys, or private credentials. The example settings file contains only non-secret values.

Reason: The project is shared and self-hosted, so its licence and its secret-free contents are part of what is released.

Risk: none.

## DATA FLOW

### SYS-1: Dashboard and page navigation

1. The browser requests a page address from the Game Server through CON-1.
2. The Game Server returns the browser app entry page through CON-1, or a page not found response when no build exists.
3. The Web App chooses the page from the address and reads its own browser game registry for each game name and description.
4. The Web App shows the dashboard, game page, play page, or not-found page, and every page keeps the site title link back to the dashboard.

### SYS-2: Player IDs without passwords

1. The Web App collects a typed name and checks the outgoing player request with CON-4.
2. The Web App sends the list or create request to the Game Server through CON-1.
3. The Game Server checks the request with CON-7, applies the player ID syntax from the API Contract, and compares the folded name against its stored players to decide whether the name is taken.
4. The Game Server returns the player list, the created player, or the player-exists error through CON-1.
5. The Web App shows the names on both game pages and keeps a refused name out of the list.

### SYS-3: Game page, save slots, and starting a game

1. The Web App requests the slot list and the leaderboard from the Game Server through CON-1.
2. The Game Server asks the game rules through CON-5, CON-6, or CON-15 to read each stored save and build its summary, then returns every slot in slot order through CON-1.
3. The player selects an empty slot, a player identity, and any game options. The Web App checks the start request with CON-4 and sends it through CON-1.
4. The Game Server checks the request with CON-7, confirms the slot is empty and the player exists, asks the game rules through CON-5, CON-6, or CON-15 to validate the options and create the new state, chooses the seed, and stores the save with this device as its holder.
5. The Game Server returns the opened save through CON-1. The Web App asks the game rules through CON-2, CON-3, or CON-14 to read the state and opens the play screen.

### SYS-4: Continue a saved game on any device

1. The Web App sends an open request with the slot, save identifier, and device identity through CON-1.
2. The Game Server checks the request with CON-7 and confirms the slot still holds that save.
3. The Game Server asks the game rules through CON-5, CON-6, or CON-15 to upgrade and check the stored state. A Number Game save written before Reshuffle existed upgrades to one Reshuffle use while its board, score, stage, Add Numbers uses, and hints stay unchanged. On a readable state the server moves the device lock to this device and returns the full state through CON-1. A broken state returns the broken-save error and leaves the lock where it was.
4. The Web App asks the game rules through CON-2, CON-3, or CON-14 to read the state and renders the same board, score, stage, hand, and remaining action uses, such as a spent Reshuffle, that were saved, whoever the player is.

### SYS-5: Save automatically and report failures

1. The Web App applies the player's move, including a match, Add Numbers, Reshuffle, a hint, a Block Game placement, or a Colour Game pop, with the game rules through CON-2, CON-3, or CON-14, updates the screen at once, and places the move in its own pending queue.
2. The Web App sends the numbered move to the Game Server through CON-1.
3. The Game Server checks the request with CON-7 and verifies the save identity, the device lock, and the move number. It then asks the game rules through CON-5, CON-6, or CON-15 to apply the move and stores the new state, format version, move count, and remaining action uses.
4. The Game Server returns the move outcome through CON-1. The Web App clears the pending move, or keeps it and retries after one, two, five, and ten seconds, repeating the ten-second wait until a retry succeeds.
5. A network or server failure shows the save banner in the Web App and offers no reload. A refusal that needs a fresh state shows the matching notice and either reloads the save or offers the save slots and the dashboard.

### SYS-6: Hand a save to the device that opened it most recently

1. The Web App opens a save with its device identity through CON-1.
2. The Game Server checks the save and asks the game rules through CON-5, CON-6, or CON-15 to read it. On success it records this device as the save holder and returns the state through CON-1. A slot list request never changes the holder.
3. When an earlier device next submits a move through CON-1, the Game Server compares the device identity before asking the rules to apply anything and returns the opened-elsewhere error without changing the save.
4. The Web App stops saving that game and shows the opened-elsewhere notice. The device that opened the save later keeps it until another device opens it.

### SYS-7: Delete saves and follow old links safely

1. The Web App sends a delete or open request with the slot and save identifier through CON-1.
2. The Game Server checks the request with CON-7 and compares the named save identifier with the save currently in that slot. An empty slot or a different save returns the save-gone error before any lock or rules work.
3. For a delete, the Game Server removes only the matching save and returns an empty answer. For an open, it asks the game rules through CON-5, CON-6, or CON-15 to read the state before returning it.
4. The Web App shows the updated slot list, the play page, or the outdated link page with the save slots and dashboard links and no reload control.

### SYS-8: Show broken saves and unreadable scores without hiding the rest

1. The Web App requests the slot list and high scores through CON-1.
2. The Game Server reads the stored rows and asks the owning game rules through CON-5, CON-6, or CON-15 to upgrade and check each value. The rules ask the stored value checks through CON-8, CON-9, or CON-16 whether the fields and numbers are valid. A Number Game save from before Reshuffle existed upgrades to one Reshuffle use and stays readable.
3. A save that cannot be read is returned as a broken slot with its save identifier and no summary. A high score that cannot be read is left out before the limit is applied. Readable records keep their summaries and score order.
4. The Game Server returns the slot list and high scores through CON-1, and the Web App shows the broken slot so it can still be deleted.
5. Opening or moving a broken save returns the broken-save error and changes nothing. Deleting it removes the slot.

### SYS-9: Compare results on leaderboards and personal bests

1. The Web App requests high scores or personal bests with the game, category, and limit through CON-1 and checks the request shape with CON-4.
2. The Game Server checks the request with CON-7, confirms the game and reads its category identifiers from the game rules, reads the stored results, and asks the rules through CON-5, CON-6, or CON-15 to check each stored summary. The stored value checks through CON-8, CON-9, or CON-16 report unreadable details.
3. The Game Server omits unreadable results before applying the limit, sorts by score with the earlier finish first on a tie, and returns the ranked list or each player's best readable result per category through CON-1.
4. The Web App formats each result with its browser game module, using its own category labels for the identifiers the rules return, and shows the leaderboard and personal bests. A finished game writes its one result during the move flow in SYS-29.

### SYS-10: Play the Number Game board and make matches

1. The Web App receives the opened save through CON-1 and asks the Number Game Rules through CON-2 to read the state and confirm the board and first stage.
2. The player selects two cells. The Web App asks the Number Game Rules through CON-2 whether the selection is a match and receives the new state or a refusal.
3. The Web App updates the board and shows the clear or the mismatch flash from its own interface state.
4. The Web App sends the accepted move to the Game Server through CON-1. The Game Server checks it with CON-7 and asks the Number Game Rules through CON-5 to apply the same move to the canonical state and store it.
5. The Game Server returns the outcome through CON-1. If the server refuses a state the browser accepted, the Web App shows the reload notice instead of trusting its local copy.

### SYS-11: Match across rows, columns, diagonals, and reading order

1. The Web App passes the two selected cells and the current Number Game state to the Number Game Rules through CON-2.
2. The Number Game Rules check the row, column, diagonal, and reading order paths, including the rule that a path stops at the board edge, and return the accepted match or the not-a-pair or no-line-of-sight refusal.
3. The Web App clears the pair or flashes the cells, then sends an accepted match to the Game Server through CON-1.
4. The Game Server applies the same line-of-sight check through CON-5, stores the accepted state, and returns the outcome through CON-1.

### SYS-12: Remove empty rows and score Number Game moves

1. The Web App asks the Number Game Rules through CON-2 to apply a match.
2. The Number Game Rules clear the pair, remove only fully empty rows, move the rows below up, and add the pair and row points. They return the new state and the points earned.
3. The Web App shows the points and the row movement, then sends the match to the Game Server through CON-1.
4. The Game Server applies the same match through CON-5, stores the new score and board, and returns the outcome through CON-1.

### SYS-13: Add Numbers at the end of the board

1. The Web App asks the Number Game Rules through CON-2 to apply Add Numbers.
2. The Number Game Rules check the remaining uses, choose digits from the numbers still on the board, place them after the last number in reading order, keep every pairing set even, and return the new state or the no-uses-left refusal.
3. The Web App updates the board and remaining uses, then sends the accepted move to the Game Server through CON-1.
4. The Game Server applies the same Add Numbers move through CON-5, stores the state, and returns the outcome through CON-1. A refusal leaves the board unchanged.

### SYS-14: Choose a Number Game difficulty and use hints

1. The Web App sends the chosen difficulty with the start request through CON-1. The Game Server checks it with CON-7 and asks the Number Game Rules through CON-5 to validate the preset and create the state with the server's seed.
2. The Web App reads the preset's Add Numbers uses, hint allowance, and opening pair range from the Number Game Rules through CON-2 and shows the matching controls.
3. When the player asks for a hint, the Web App asks the Number Game Rules through CON-2 to find a pair. The rules spend one hint only when a pair exists and return the highlighted pair or the no-hints-left or no-pair-available refusal.
4. The Web App sends the accepted hint move to the Game Server through CON-1. The Game Server applies it through CON-5, stores the new hint count, and returns the outcome.

### SYS-15: Clear Number Game stages and finish a game

1. The Web App asks the Number Game Rules through CON-2 to apply a match or Add Numbers.
2. When the board becomes empty, the Number Game Rules add the stage bonus, advance the stage, fill a new board, and restore the preset's Add Numbers uses and hints while leaving Reshuffle spent. When no pair is left and both Add Numbers and Reshuffle are used up, they report game over with the final score and stage.
3. The Web App shows the new stage or the game over panel and, when no pair is left, suggests the remaining actions: Add Numbers, Reshuffle, or both. It then sends the move to the Game Server through CON-1.
4. The Game Server applies the same move through CON-5. On game over it records exactly one result with the player and summary, frees the slot, and returns the result through CON-1.
5. The Web App shows the final score and stage with the new game and dashboard choices. A game left in progress stays in its slot.

### SYS-16: Show Number Game feedback and sounds

1. The Web App receives the move outcome from the Number Game Rules through CON-2 and keeps the score, stage, and cleared cells in its display state.
2. The Web App chooses the matching sound, cheer words, burst, or floating points for every Number Game event, including a Reshuffle, from its own game module and shared sound player, and plays or shows them only when the device has sound on.
3. A mute choice stops the sound and the cheer words without changing the board, score, or saved state.

### SYS-17: Play the Block Game board and hands

1. The Web App receives the opened save through CON-1 and asks the Block Game Rules through CON-3 to read the state and confirm the fixed board and current hand.
2. The Block Game Rules own the board and hand, and the Web App draws the three shape slots and the empty cells from that state.
3. The player places a shape. The Web App asks the Block Game Rules through CON-3 to apply the placement and receives the new state or a refusal.
4. The Web App sends the accepted move to the Game Server through CON-1. The Game Server checks it with CON-7 and applies it through CON-6, storing the same hand and board.

### SYS-18: Block Game shapes and colours

1. When a Block Game starts, the Game Server asks the Block Game Rules through CON-6 to create the state with the server's seed.
2. The Block Game Rules choose each shape from their fixed catalogue, with its fixed orientation, colour, and block cells, and write the hand into the state.
3. The Game Server stores and returns the state through CON-1. The Web App asks the Block Game Rules through CON-3 for each shape description and draws the same cells and colours.
4. A placement is checked against the same catalogue by the Block Game Rules on both sides, and no rotation path exists.

### SYS-19: Deal only fair Block Game hands

1. The Game Server chooses a seed and asks the Block Game Rules through CON-6 to start the game.
2. The Block Game Rules draw a hand, search for an order that places all three shapes while clearing lines after each placement, redraw an unfair hand within their limit, and fall back to three single cells when needed.
3. The Game Server stores the fair hand and returns the state through CON-1. The Web App reads the same hand through CON-3 and only displays it.
4. Each later placement updates the state on both sides through CON-3 and CON-6, so the next hand is dealt from the same board and generator state.

### SYS-20: Place Block Game shapes by drag or by two selections

1. The Web App owns drag, slot selection, destination selection, keyboard focus, and accessible names.
2. While a shape is selected, the Web App asks the Block Game Rules through CON-3 whether it fits and which lines it would clear, and shows the preview.
3. On a drop or a destination choice, the Web App asks the Block Game Rules through CON-3 to apply the placement and sends the accepted move to the Game Server through CON-1.
4. The Game Server checks the move with CON-7 and applies it through CON-6. A refusal returns its reason through CON-1, and the Web App keeps the shape in its slot and shows the refusal feedback.

### SYS-21: Clear Block Game lines and build streaks

1. The Web App asks the Block Game Rules through CON-3 to apply a placement.
2. The Block Game Rules clear every full row and column, count the crossing cell once for each cleared line, add one point per placed block and the line points with the streak, then update the streak and hand. They return the new state and the cleared cells.
3. The Web App shows the score, streak, and clear effect, then sends the move to the Game Server through CON-1.
4. The Game Server applies the same placement through CON-6, stores the new score, streak, and lines, and returns the outcome through CON-1.

### SYS-22: Finish a Block Game and show its feedback

1. After a placement, the Web App asks the Block Game Rules through CON-3 whether any shape left in the hand still fits anywhere.
2. When none fits, the Block Game Rules report game over with the final score and lines cleared. The Web App sends the placement to the Game Server through CON-1.
3. The Game Server applies the same placement through CON-6, records exactly one result, frees the slot, and returns the result through CON-1.
4. The Web App shows the game over panel with the new game and dashboard choices and plays the game over feedback from its own sound player.
5. A game left in progress stays in its slot. A game that has ended leaves the slot empty.

### SYS-23: Control sound and remember the choice per device

1. The Web App owns the sound player, the mute control, and the device-local mute choice.
2. Every page shows the same control in its header. The control states both the current state and the action, and changing it starts or stops sounds on that device only.
3. The Web App reads the stored choice when it starts and writes the new choice when the control is used. No server or game rules are involved.

### SYS-24: Respect the device motion setting

1. The Web App reads the device reduced-motion preference and passes it to its effects.
2. Moving effects are removed or reduced, while cleared cells keep a static highlight and points and cheer words stay visible for the same time.
3. A refused move keeps colour, a static mark, and a message, so the refusal remains clear without motion.

### SYS-41: Rearrange the board with Reshuffle

1. The Web App reads the Reshuffle control and its remaining use for the round from the Number Game state through CON-2 and shows the control with the other Number Game actions.
2. The player selects Reshuffle. The Web App asks the Number Game Rules through CON-2 to apply the reshuffle move. The rules spend the one use, keep every digit count, arrange the remaining digits in reading order from the first cell, and draw the arrangement from the seeded generator through CON-10 so the rules' required number of non-overlapping pairs has line of sight. The stage, score, and every digit are unchanged.
3. The Web App shows the rearranged board and the spent use, plays the Reshuffle feedback from its own sound player, and sends the reshuffle move to the Game Server through CON-1 after checking it with CON-4.
4. The Game Server checks the request with CON-7 and asks the Number Game Rules through CON-5 to apply the same move to the canonical state. It stores the new board and spent use in the save.
5. A later stage clear restores only Add Numbers uses and hints, so Reshuffle stays spent. Any device that opens the save reads the same state through CON-1 and CON-2 and shows no uses left. A second Reshuffle is refused with no-uses-left and changes nothing.

### SYS-42: Play the Colour Game board and choose a difficulty

1. The Web App sends the chosen difficulty with the start request to the Game Server through CON-1 and checks the request with CON-4.
2. The Game Server checks the request with CON-7, chooses the seed, and asks the Colour Game Rules through CON-15 to validate the preset and create the state. It stores the save with this device as its holder.
3. The Colour Game Rules draw a starting board with the preset's colour set through CON-17, check that at least one group of 2 or more tiles touches on a side, and return the state.
4. The Game Server returns the opened save through CON-1. The Web App asks the Colour Game Rules through CON-14 to read the state and renders the board, the colour legend, and the tile symbols and accessible names.

### SYS-43: Select and pop connected groups with two selections

1. The player selects a tile. The Web App asks the Colour Game Rules through CON-14 for the group that touches on a side and receives the highlighted group and its tile count and points preview, or the isolated-tile refusal.
2. A second selection of a tile in the highlighted group asks the Colour Game Rules through CON-14 to pop the group and returns the new state and the popped cells. A selection in another valid group moves the highlight, and an empty cell clears the highlight.
3. The Web App shows the pop and sends the accepted pop move to the Game Server through CON-1 and CON-4.
4. The Game Server checks the request with CON-7 and asks the Colour Game Rules through CON-15 to apply the same pop to the canonical state, then stores the board, score, tiles left, and difficulty.
5. The Game Server returns the outcome through CON-1. A first selection that pops nothing is never saved.

### SYS-44: Let tiles fall and close empty columns

1. The Web App asks the Colour Game Rules through CON-14 to apply a pop.
2. The Colour Game Rules remove the popped group, let the remaining tiles in each column fall to the bottom without changing their top-to-bottom order, then close every fully empty column and move the columns to its right left.
3. The Web App shows the fallen and shifted board and sends the move to the Game Server through CON-1.
4. The Game Server applies the same move through CON-15, stores the resulting board, and returns the outcome through CON-1.

### SYS-45: Score Colour Game pops and finish a game

1. The Web App asks the Colour Game Rules through CON-14 to apply a pop.
2. The Colour Game Rules add the group points for the popped tile count and return the new score and tiles left.
3. When 0 tiles remain or no two tiles of the same colour touch on a side, the rules end the game. With fewer than 10 tiles left they add the clear bonus for the tiles left; with 10 or more tiles left they add none.
4. The Web App shows the game over panel and sends the move to the Game Server through CON-1. The Game Server applies the same move through CON-15, records exactly one result under the difficulty category, frees the slot, and returns the result through CON-1.
5. The Web App shows the final score and the tiles left or board cleared, with the new game and dashboard choices. A game left in progress stays in its slot.

### SYS-46: Show Colour Game feedback and sounds

1. The Web App keeps the popped cells, points, and tiles left from the applied move in its display state.
2. The Web App chooses the matching selection tone, pop sound, cheer, wrong-match sound, game over cheer with bells, or groan for every Colour Game event from its own game module and shared sound player, and plays or shows them only when the device has sound on.
3. A mute choice stops the sound and the cheer words without changing the board, score, or saved state.

### SYS-25: Browser pages and routes

1. The browser requests a page address from the Game Server through CON-1.
2. The Game Server returns the browser app entry page through CON-1 for a non-API GET, or a JSON not-found error for an unknown API path.
3. The Web App matches the address to a page. Compatibility addresses open the game page, a play address without a save identifier opens the outdated link page, and an unknown address opens the not-found page.
4. A play page then requests its save through CON-1. A gone save shows the game over notice with the save slots and dashboard links and no reload control. A failed request shows the load message with try again and save slots.

### SYS-26: HTTP conventions and error codes

1. The Web App checks each outgoing request with CON-4 and sends it through CON-1.
2. The Game Server checks the request with CON-7. A missing or malformed part becomes the invalid-request error before any game or storage work starts.
3. The Game Server maps each refusal to its own status and error code and returns the single error shape through CON-1. Unexpected details go only to the server log.
4. The Web App checks the error body with CON-4. It branches on the save-gone and opened-elsewhere codes by name and shows every other code through its message.

### SYS-27: Health and player routes

1. The Release Package probes the health route through CON-12. The Web App requests the player list or sends a create request through CON-1, checking the outgoing shape with CON-4.
2. The Game Server checks the request with CON-7 and answers health itself. For a create, it applies the player ID syntax from the API Contract and checks the folded name against its stored players.
3. The Game Server returns the health answer, the player list, the created player, or the player-exists or invalid-request error through CON-1.
4. The Web App shows the updated names and keeps a refused name out of the list.

### SYS-28: Slot and save routes

1. The Web App sends a list, start, open, or delete request through CON-1 with the needed game, slot, save identifier, player, options, and device identity, after checking it with CON-4.
2. The Game Server checks the request with CON-7 and confirms the game, the slot range, the player, and the save identity. A slot above the configured count, an unknown game, an unknown player, a used slot, or a different save returns its own error before any state change.
3. For a start, the Game Server asks the game rules through CON-5, CON-6, or CON-15 to validate the options and create the state, chooses the seed, and stores the save with this device as holder. For an open, it asks the rules to read the state and moves the lock only after a readable answer. For a delete, it removes only the matching save.
4. The Game Server returns the slot list, the opened save, or the empty delete answer through CON-1. Listing slots never changes a device lock, and opening does not change the last played time.

### SYS-29: Move route

1. The Web App applies the move locally through CON-2, CON-3, or CON-14 and sends the numbered move through CON-1 after checking it with CON-4.
2. The Game Server checks the request with CON-7 and confirms the game, slot, and save identity before the lock check. It then checks the device lock and the move number: the next number applies, a repeat of the last applied move returns its outcome without applying it again, and any other number is out of order.
3. The Game Server asks the game rules through CON-5, CON-6, or CON-15 to apply the move, including an action move such as Add Numbers, a hint, or Reshuffle, or a Colour Game pop. A malformed move shape is a request error, a well-formed rule break returns a refusal reason, and a stored state that cannot be read returns broken-save.
4. On an accepted move, the Game Server stores the new state, format version, move count, and last played time in one save. When the move ends the game, it records exactly one result with one player and frees the slot in the same change.
5. The Game Server returns the game over flag and the result when present through CON-1. The Web App clears the pending move, retries a failed send, or shows the matching save notice.

### SYS-30: High score and personal best routes

1. The Web App requests high scores or personal bests with the game, optional category, and limit through CON-1, after checking the request with CON-4.
2. The Game Server checks the request with CON-7, confirms the game and its categories, checks that a personal-best player exists, and reads the stored results.
3. The Game Server asks the game rules through CON-5, CON-6, or CON-15 to upgrade and check each stored summary, with the stored value checks through CON-8, CON-9, or CON-16 reporting bad details. A legacy result that names several players is read with its first stored player.
4. Unreadable results are omitted before the limit, readable results are ordered by score with the earlier finish first on a tie, and personal bests keep the best readable result per category in category order.
5. The Game Server returns the ranked list or personal bests through CON-1, and the Web App shows them on the game page.

### SYS-31: Serve the browser app from the same address

1. The browser requests a page address from the Game Server through CON-1.
2. The Game Server sends API paths to the API routes. An unknown API path returns a JSON not-found error, and a non-GET request outside the API also returns a JSON not-found error.
3. A GET outside the API returns the built browser app entry page when the build exists. When it does not exist, the Game Server logs a warning and returns a page not found response.
4. The Web App starts from the returned entry page and routes the address to the matching page.

### SYS-32: Environment configuration

1. The Game Server reads its address, port, data folder, and slot count from the environment at startup.
2. An unset value uses the documented default. An empty, out-of-range, or wrongly shaped value stops startup with an error naming the setting and its allowed range, so no server starts.
3. The Game Server keeps the accepted values for the life of the process and uses them for listening, storage, slot listings, and the release health answer.

### SYS-33: Data directory and persistence

1. The Game Server checks that its configured data folder can be written before it opens the database.
2. It creates a missing folder and database file, then brings the schema up to the version it knows with append-only migrations.
3. Players, saves, and high scores are written to that one database file, and every later read goes back to it, so a restart or a rebuilt container keeps the same records.
4. An unwritable folder stops startup with an error naming the folder and the running user.

### SYS-34: Container runtime and health check

1. The Release Package builds the Web App through CON-13 and the Game Server through CON-12, then places both built artifacts in one image with a non-root user, one published port, and a mounted host data folder.
2. The Release Package starts the Game Server through CON-12 with the container address, port, data folder, and slot count.
3. The Game Server checks its settings and data folder, opens the database, starts listening, and answers health.
4. The Release Package probes health every 30 seconds with a five-second timeout, after a ten-second start period. The container becomes healthy when the probe succeeds and unhealthy after three failures.
5. An unwritable data folder stops the server with a clear error, and a failed probe is reported as an unhealthy container.

### SYS-35: Trusted local network without accounts

1. The Game Server serves every page and API request without a sign-in, password, or account check, and the Web App shows no account screen.
2. A player is identified only by the chosen player ID, and any device on the local network can list and use those IDs through CON-1.
3. No component holds a public hosting, account, or password setting.

### SYS-36: Current mobile and desktop browsers without installation

1. The Game Server delivers the Web App through CON-1 as ordinary browser files, with no native package or install step.
2. The Web App uses touch, mouse, and keyboard input, keeps phone portrait and laptop layouts free of sideways scrolling, and needs no app installation.
3. No component produces or depends on a native mobile app.

### SYS-37: Linux host with Node.js 24 or newer, or Docker

1. The Release Package supplies the direct Node.js route and the packaged Docker route.
2. The direct route builds every workspace and starts the Game Server on Node.js 24 or newer.
3. The packaged route builds the same artifacts into the container image and starts the same server through CON-12, so the host needs Docker and the compose plugin instead of a local Node.js install.

### SYS-38: MIT licence

1. The Release Package includes the MIT licence text and the project's copyright holder in the release contents.
2. The licence file is tracked with the project and is not generated per deployment.

### SYS-39: Wikimedia Commons audio credits

1. The Web App ships every recorded clip with its source, author, licence, and a note of changes in one credits document.
2. The credits document names Wikimedia Commons and keeps the recorded clips separate from the MIT licensed code.
3. A clip without a credit entry is incomplete and fails the check.

### SYS-40: No secrets in the project files

1. The Release Package tracks the example settings file with non-secret values only.
2. The Game Server reads real settings from the host environment or a host settings file that is not tracked.
3. A tracked password, secret key, or private credential is a release failure.

## COMPONENTS

### Web App

Responsibility: Presents every page and play screen, runs the browser copy of a game for immediate feedback, and manages saving, sound, and device-local preferences.

Implements: SYS-1, SYS-2, SYS-3, SYS-4, SYS-5, SYS-6, SYS-7, SYS-8, SYS-9, SYS-10, SYS-11, SYS-12, SYS-13, SYS-14, SYS-15, SYS-16, SYS-17, SYS-18, SYS-19, SYS-20, SYS-21, SYS-22, SYS-23, SYS-24, SYS-25, SYS-26, SYS-36, SYS-39, SYS-41, SYS-42, SYS-43, SYS-44, SYS-45, SYS-46

Owns:

- Data: the browser working copy of the open game, the pending move queue, the device identity, the device mute choice, page and selection state, the browser game registry, and the display labels for each game's high score categories.
- Decisions: which page to show, how to present errors and feedback, when to retry a failed save, how to turn input into a move, which game action to offer or suggest when a board has no pair, how each Number Game action's reset scope is presented, how a Colour Game group highlight and points preview are presented, which sound or effect to play, and whether motion is reduced.

Connections: CON-1, CON-2, CON-3, CON-14, CON-4, CON-13

Module design: [MODULES/web-app.md](MODULES/web-app.md)

### Game Server

Responsibility: Owns the shared players, saves, and results, applies every accepted move authoritatively, and serves both the API and the browser app.

Implements: SYS-2, SYS-3, SYS-4, SYS-5, SYS-6, SYS-7, SYS-8, SYS-9, SYS-15, SYS-22, SYS-26, SYS-27, SYS-28, SYS-29, SYS-30, SYS-31, SYS-32, SYS-33, SYS-34, SYS-35, SYS-45

Owns:

- Data: canonical players, saves, high scores, device locks, save identifiers, move counts, last played times, schema version, runtime settings, and the server game registry.
- Decisions: whether a player ID is taken, which game and rules handle a request, whether a request is valid, how to respond when the game rules report a save or result as unreadable, whether a move is next, repeated, or out of order, which device holds a save, when to record the result and free the slot after the game rules report game over, which seed starts a game, which status and error code to return, and whether a page request gets the app or a JSON error.

Connections: CON-1, CON-5, CON-6, CON-15, CON-7, CON-12

Module design: [MODULES/game-server.md](MODULES/game-server.md)

### Number Game Rules

Responsibility: Owns every Number Game rule and stored format that the browser and the server must agree on.

Implements: SYS-3, SYS-4, SYS-5, SYS-8, SYS-9, SYS-10, SYS-11, SYS-12, SYS-13, SYS-14, SYS-15, SYS-28, SYS-29, SYS-30, SYS-41

Owns:

- Data: the Number Game state, board and digits, score, stage, difficulty, remaining Add Numbers uses, hints, and the one Reshuffle use for the round, the random generator state, and the high score category identifiers in their order.
- Decisions: legal matches and line of sight, row removal and scoring, the Add Numbers count and digits, hint availability, Reshuffle availability and arrangement, stage clear, which action uses reset on a new stage, game over, the summary and detail fields, which stored versions upgrade to which values, and whether a stored value is readable.

Connections: CON-2, CON-5, CON-8, CON-10

Module design: [MODULES/number-game-rules.md](MODULES/number-game-rules.md)

### Block Game Rules

Responsibility: Owns every Block Game rule and stored format that the browser and the server must agree on.

Implements: SYS-3, SYS-4, SYS-5, SYS-8, SYS-9, SYS-17, SYS-18, SYS-19, SYS-20, SYS-21, SYS-22, SYS-28, SYS-29, SYS-30

Owns:

- Data: the Block Game state, board, shape catalogue and deal weights, shape slots and hand, score, streak, lines cleared, the random generator state, and the single high score category identifier.
- Decisions: each shape's cells, orientation, and colour, the fair hand deal, placement legality, line clearing, scoring and streak, hand refill and game over, the summary and detail fields, which stored versions upgrade to which values, and whether a stored value is readable.

Connections: CON-3, CON-6, CON-9, CON-11

Module design: [MODULES/block-game-rules.md](MODULES/block-game-rules.md)

### Colour Game Rules

Responsibility: Owns every Colour Game rule and stored format that the browser and the server must agree on.

Implements: SYS-3, SYS-4, SYS-5, SYS-8, SYS-9, SYS-28, SYS-29, SYS-30, SYS-42, SYS-43, SYS-44, SYS-45

Owns:

- Data: the Colour Game state, board and coloured tiles, score, tiles left, difficulty, the colour set and symbols, the random generator state, and the high score category identifiers in their order.
- Decisions: the board size and starting groups, which tiles touch on a side, valid group selection, group pop, tile fall and empty-column close, group and clear-bonus scoring, game over, the summary and detail fields, which stored versions upgrade to which values, and whether a stored value is readable.

Connections: CON-14, CON-15, CON-16, CON-17

Module design: [MODULES/colour-game-rules.md](MODULES/colour-game-rules.md)

### API Contract

Responsibility: Owns the shared written shape of every HTTP request, success answer, error body, and route identifier.

Implements: SYS-2, SYS-25, SYS-26, SYS-27, SYS-28, SYS-29, SYS-30

Owns:

- Data: the request, answer, error, and route identifier shapes, including the player ID syntax and the Colour Game options, move, and result shapes.
- Decisions: whether a value matches the shared HTTP contract.

Connections: CON-4, CON-7

Module design: [MODULES/api-contract.md](MODULES/api-contract.md)

### Stored Value Checks

Responsibility: Owns the shared way a game reads a stored object back without trusting it.

Implements: SYS-8, SYS-28, SYS-29, SYS-30

Owns:

- Data: no persistent data and no game-specific fields. It holds only the shared shape of a stored format upgrade.
- Decisions: whether a stored object has exactly the expected fields, whether the numbers are whole, and whether an unknown field is present.

Connections: CON-8, CON-9, CON-16

Module design: [MODULES/stored-value-checks.md](MODULES/stored-value-checks.md)

### Seeded Random

Responsibility: Owns the deterministic random sequence that both the browser and the server draw from.

Implements: SYS-4, SYS-10, SYS-13, SYS-14, SYS-15, SYS-17, SYS-19, SYS-21, SYS-41, SYS-42

Owns:

- Data: no persistent data. The generator state inside each game state belongs to that game's rule package.
- Decisions: which value a given generator state produces next.

Connections: CON-10, CON-11, CON-17

Module design: [MODULES/seeded-random.md](MODULES/seeded-random.md)

### Release Package

Responsibility: Turns the built apps into one self-hostable release with a container, documented settings, a licence, and secret-free contents.

Implements: SYS-34, SYS-37, SYS-38, SYS-40

Owns:

- Data: the container image, the compose mapping, the example settings values, the licence file, and the release contents.
- Decisions: which built artifacts enter the image, how host settings and the data folder map into the container, and which files are tracked and secret-free.

Connections: CON-12, CON-13

Module design: [MODULES/release-package.md](MODULES/release-package.md)
