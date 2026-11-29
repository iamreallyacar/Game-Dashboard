# Web

This folder is the Svelte browser app, `@local/web`, built with Vite. It shows the dashboard and the games. Where it sits among the other parts is in `ARCHITECTURE.md`, and the server calls it makes are in `API.md`.

## Files

`src` is laid out by job:

| Path | Job |
| --- | --- |
| `main.ts` and `App.svelte` | Start the app, show the header with the dashboard link, and pick the page for the current URL |
| `app.css` | Shared look of every page, built for phone portrait screens first |
| `routing/` | Page paths and page routing with the browser history |
| `api/` | One function per server route. Every answer is checked with the shared schemas from `@local/game-server-api` before it is used |
| `api/device-id.ts` | The random device ID kept in local storage and sent in the `x-device-id` header |
| `saving/move-sync.ts` | Sends moves to the server one at a time and in order, retries failed saves, and stops when the save was opened elsewhere or is gone |
| `games/` | The browser game registry, each game's browser module in its own folder, and the pieces the play screens share: `timed-state.svelte.ts`, the messages and effects that show for a while and then clear |
| `audio/` | The shared sound player and `bell-tones.ts`, the bell that the games build their chimes from. The player plays tones made in the browser and recorded clips (bundled mp3 files with their credits in `audio/clips/CREDITS.md`, fetched once, decoded once, and preloaded by each play screen), and keeps the mute choice from the header button in local storage (PL-18, PL-19) |
| `test-support/` | Helpers for the tests, such as a local storage kept in memory. Only tests use them |
| `pages/` | One Svelte component per page: dashboard, game, play, outdated play link, and not found |
| `components/` | Pieces of pages: the sound mute button, the game leaderboard, the save slot list, the new game setup, the player ID picker, the save status banner, the save gone notice, the top results table, and the personal bests list. Also the pieces every play screen shares: the status bar, the game over panel, and the points pop-up that floats up from a board cell. `board-grid-line.ts` and `pop-up-timing.ts` hold the grid line width and the pop-up length, which both the code and the CSS read |

## Pages

| Path | Page |
| --- | --- |
| `/` | Dashboard with every registered game |
| `/games/:gameId` | Game page with the leaderboard and the save slots: a used slot continues or deletes its game, and an empty slot asks for a player ID and the game's options on the same page, then starts a new game (PS-22) |
| `/games/:gameId/new`, `/games/:gameId/load`, and `/games/:gameId/high-scores` | Paths of pages that are now part of the game page. They open the game page, so old links and bookmarks still work |
| `/games/:gameId/slots/:slotNumber/saves/:saveId` | Opens the save and shows the game's play screen |
| `/games/:gameId/slots/:slotNumber` | An older play link without a save id. It opens no game and links to the save slots and the dashboard (PS-20) |
| Any other path | Not found page with a link to the dashboard |

## Saved game play

The play page of a saved game loads the save and hands its state to the game's play screen. The play screen applies each move with the rules package, then hands the move to the move sync. Network errors and server errors are retried with growing waits, and the save status banner tells the player while that happens. A move the server refuses, or a save that was opened on another device, stops saving and offers to reload the game from the server. A save that is gone, because the game ended, was deleted, or a new game took the slot, stops saving too. Then the page offers the save slots and the dashboard, never a reload, and reloading the page shows the same message. A finished game still shows its game over panel, since the last move was saved before the slot was emptied. Leaving the page while moves are still unsaved shows the browser's leave warning. Leaving through a link inside the app shows no warning, so the move sync still sends the moves that are queued, without retrying a send that fails. (PS-07, PS-08, PS-18, PS-19)

## Sounds and effects

Sounds and effects only show what happened and never change the game state. Each play screen picks the sound for an event, including game over, from its game's sounds file (`number-game-sounds.ts` or `block-game-sounds.ts`) and plays it with the shared sound player. After a match it also hands the board a short-lived match effect: a burst on both cleared cells, and the points earned with the Chinese words of the cheer beside them, placed with the cell positions from before the move. The Block Game play screen does the same after a line clear, with a flash on the cleared cells. (NG-30, NG-31, BG-17, BG-18, PL-18)
