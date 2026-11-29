# API

This file holds the interfaces of the server: routes, answer shapes, the error format, and the conventions they follow. The request and answer schemas are TypeBox schemas in `packages/game-server-api` (`src/index.ts` lists them), shared by the server and the browser app. How the server works inside is described in `apps/server/README.md`.

## Conventions

- Error shape: the codes are listed under Error codes. Every error response has the shape `{ "error": "<code>", "message": "<text>" }`. A refused move also has a `reason` field, such as `not-a-pair`.
- Game lookup: a lookup with an unknown game id is refused with 404 and `unknown-game`.
- Save id: the slot list, the start answer, and the open answer all carry the save id. Open, move, and delete name the save in the URL. If the slot is empty or holds a different save, they are refused with status 410 and the error `save-gone`, and nothing changes. This check comes before the lock check, so a stale page is never offered to take the lock of a newer game. (PS-19, PS-21)
- Device ID: requests that start, open, or make a move in a save must send an `x-device-id` header. The browser makes up a random device ID once and keeps it. Opening a save moves its lock to that device, and moves from any other device are refused with the error `opened-elsewhere`. Delete sends no device ID and ignores the lock. (PS-18)
- Move number: each save counts the moves applied to it, and the start and open answers carry that count as `moveCount`. A move request carries a `moveNumber`, a whole number that starts at 0 for the first move of a save and goes up by one for each move. When it equals the count, the move is applied and the count goes up by one in the same update. When it is one less than the count, the move is a repeat of the last applied move whose answer was lost, so it is not applied again and the answer is 200 `{ "gameOver": false }`. Any other number is refused with 409 and the error `move-out-of-order`, and nothing changes. A repeat of a move that ended the game finds the slot empty and is refused with `save-gone`. (PS-07, PS-08)
- Stored formats: a stored game state or high score detail that is newer than the server knows, or fails its check, is refused with the error `broken-save` or `broken-high-score`.
- Player IDs: there is no sign in, since player IDs have no password (PS-02), so the routes trust the player ID in the body, and refuse one that is not a known player ID with 404 and `unknown-player`.
- Static files: paths outside `/api/` serve the built browser app from `apps/web/dist`, and unknown pages get its `index.html` so the browser app can handle its own page routing. If the browser app has not been built, the server logs a warning and serves only the API.

## Routes

| Method and path | Job |
| --- | --- |
| `GET /api/health` | Reports that the server is running |
| `GET /api/players` | Lists player IDs |
| `POST /api/players` | Creates a player ID. Refuses a duplicate in any letter case |
| `GET /api/games/:gameId/slots` | Lists every slot, with a summary of each used one |
| `POST /api/games/:gameId/slots/:slotNumber` | Starts a new game in an empty slot and answers with its new save id |
| `POST /api/games/:gameId/slots/:slotNumber/saves/:saveId/open` | Loads a save and locks it to this device |
| `DELETE /api/games/:gameId/slots/:slotNumber/saves/:saveId` | Deletes a save, which empties its slot |
| `POST /api/games/:gameId/slots/:slotNumber/saves/:saveId/moves` | Applies one move with its `moveNumber` and saves it. A repeat of the last applied move is answered without applying it again. Ends the game when no moves are left, and then answers with the result |
| `GET /api/games/:gameId/high-scores` | Top results. Optional `category` (such as the difficulty) and `limit` |
| `GET /api/games/:gameId/personal-bests/:playerId` | A player's best result per category |

## Error codes

Every error response carries one of these codes in its `error` field (see Conventions for the shape). The Web column marks the codes the browser app reads by name, so renaming one of them breaks the app. The browser treats every other code as a plain failure and shows the `message`.

| Code | Status | Meaning | Sent by | Web |
| --- | --- | --- | --- | --- |
| `invalid-request` | 400, or the 4xx Fastify chose | The request failed its schema check, or Fastify refused it itself, such as a broken JSON body | Every route | |
| `internal-error` | 500 | An unexpected failure. The details are only in the server log | Every route | |
| `not-found` | 404 | The path is not a route, or is an unknown path under `/api/` | Any path that matches no route | |
| `unknown-game` | 404 | There is no game with that id | Every `/api/games/:gameId/` route | |
| `unknown-slot` | 404 | The slot number is above the number of slots | Start, open, delete, and move | |
| `slot-in-use` | 409 | The slot already holds a save | Start | |
| `save-gone` | 410 | The slot is empty or holds a different save | Open, delete, and move | Yes |
| `opened-elsewhere` | 409 | The save is locked to another device | Move | Yes |
| `move-out-of-order` | 409 | The `moveNumber` is neither the next number nor a repeat of the last one | Move | |
| `invalid-options` | 400 | The game's new game options failed the game's own check | Start | |
| `invalid-move` | 400 | The move failed the game's own check | Move | |
| `move-refused` | 422 | The move is well formed but breaks the rules of the game. The `reason` field says why | Move | |
| `broken-save` | 500 | A stored game state is newer than the server knows or fails its check | Slot list, open, and move | |
| `broken-high-score` | 500 | A stored high score detail is newer than the server knows or fails its check | High score and personal best routes | |
| `unknown-category` | 400 | The `category` is not a category of the game | High scores | |
| `unknown-player` | 404 | The player ID does not exist | Start and personal bests | |
| `player-exists` | 409 | The player ID is taken in any letter case | Create player | |

## High scores

High scores store a `category` used for filtering and a `details` object shown next to the score, and name the player. For the Number Game, the category is the difficulty, and the details are the stage and difficulty. For the Block Game, every result is in one category, and the details are the lines cleared. (PS-13)

A result has `playerIds`, a list with the player ID, in place of a single `playerId` field. The list shape lets the store keep the player rows in one place. Category filtering, the limit, and the order (best score first, earlier first on a tie) are described by the route.
