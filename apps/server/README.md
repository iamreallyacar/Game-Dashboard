# Server

This folder is the Fastify server, `@local/server`. It stores players, saves, and high scores in SQLite, applies moves with the rules packages, and serves the built browser app. The routes are in `API.md`, the settings are in `GUIDE.md`, and where the server sits among the other parts is in `ARCHITECTURE.md`.

## Files

`src` is laid out by job:

| Path | Job |
| --- | --- |
| `index.ts` | Reads the settings, opens the database, and starts listening |
| `config.ts` | Reads and checks the settings from environment variables |
| `app.ts` | Builds the Fastify app from its parts. Tests use it with an in-memory database |
| `http-error.ts` | The `HttpError` class and the handler that turns every error into the shared error shape |
| `request-schemas.ts` | TypeBox schemas for URL parameters and the device ID header. Request bodies and answers come from `@local/game-server-api` |
| `typed-fastify.ts` | The Fastify instance type that carries the TypeBox types |
| `database/` | Opening the SQLite file, migrations, and one store per table. The high score store covers `high_scores` and `high_score_players` |
| `games/` | The game registry, the stored format upgrade runner, and each game's server module |
| `routes/` | One file per group of routes, plus `request-lookups.ts` for the game, slot, save, and player lookups that several routes start with |
| `test-support.ts` | Test server, save builders, and the counter test game. Left out of the build |
| `counter-test-game.ts` | A tiny saved game used by the tests of shared code, so they do not depend on the rules of a real game. Left out of the build |

The server uses the SQLite support built into Node.js (`node:sqlite`), so there is no native package to compile. Request bodies, parameters, and headers are checked with TypeBox schemas, which also give the route handlers their types. Each route also has a schema for its successful answer, so a handler that returns the wrong shape fails to compile.

## High scores

A result names its player. The `high_scores` table keeps the score, category, details, and time of a result, and the `high_score_players` table with the columns `high_score_id`, `player_id`, and `position` says who was on it. The store writes a result and its player row in one savepoint, so they are written together inside or outside another transaction, when a game ends (PS-12).

## Storage

The server stores everything in one SQLite file inside `DATA_DIR`. Tables are created and upgraded by migrations that run when the server starts. (PS-03, PS-13)

Each save row has a random save id, made with `crypto.randomUUID()` when a game starts. A slot holds many games one after another, so the save id is what tells them apart. The migration that added it gave every save that already existed its own random id. (PS-19) Each save row also has a `move_count`, the number of moves applied to it. The move route applies a move only when its move number equals the count, and stores the count plus one in the same update as the new state, so a move that is sent again after a lost answer is not applied twice (PS-07).

Game states and high score summary details are stored as JSON, each with the format version of the game that wrote it. Before the server uses one, it runs the game's upgrades from the stored version to the newest, then checks it with the rules package. This works like the database migrations, but each game keeps its own list. A game that is removed from the dashboard gets a database migration that deletes its saves and high scores, since no code is left to read them. A stored format newer than the server knows, or one that fails the check, is refused instead of being loaded, with the errors listed in `API.md`. The server does not write the upgraded state back on its own. The next move saves it in the newest format.
