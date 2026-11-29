# Games

This folder holds the game registry, the stored format upgrade runner, and each game's server module. Where this folder sits among the other parts is in `ARCHITECTURE.md`.

## Registry

Every game is listed in `create-game-registry.ts`. The server modules are `number-game.ts` and `block-game.ts`, and the browser modules are the `<game>-module.ts` files in `apps/web/src/games/<game>/`, listed in `apps/web/src/games/create-browser-game-registry.ts`.

`game-registry.ts` has one lookup:

| Lookup | Use |
| --- | --- |
| `getSavedGame` | The slot, move, and high score routes |

The lookup refuses an unknown id with 404 and `unknown-game`.

## Saved game definition

A game gives `defineServerGame` this definition:

| Part | Job |
| --- | --- |
| `id`, `categories`, `newGameOptionsSchema`, `moveSchema` | The facts the shared code needs. The schemas check the new game options and every move |
| `createGame(options, seed)` | Starts a game |
| `stateUpgrades`, `parseState` | Upgrading and checking a stored state |
| `applyMove(state, move)`, `isGameOver(state)`, `summarize(state)` | Applying a move, whether the game ended, and the result for the high scores |
| `summaryDetailsUpgrades`, `parseSummaryDetails` | Upgrading and checking stored summary details |
