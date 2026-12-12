# Game Dashboard

## OVERVIEW

A self-hosted browser dashboard for playing three saved single-player puzzle games on a local network. The Number Game is a grid puzzle about clearing pairs of numbers, the Block Game is a grid puzzle about placing shapes to fill and clear rows and columns, and the Colour Game is a grid puzzle about popping connected groups of matching colour tiles.

## PURPOSE

This project gives a household or small group one private place to play quick puzzle games without accounts or public hosting. It keeps player names, progress, and scores on a local server, so anyone can start or continue a game from any device on the network, and it gives the person hosting it a small package that is simple to run and maintain.

## SCOPE

In scope:

- A self-hosted dashboard that runs on one local server and works in phone and laptop browsers.
- The Number Game, a grid puzzle where players clear pairs of numbers, use Add Numbers when stuck, and move through stages on three difficulty presets.
- The Block Game, a grid puzzle where players place hands of three shapes, clear full rows and columns, and build streaks.
- The Colour Game, a single-board grid puzzle where players pop connected groups of matching colours, the remaining tiles fall and empty columns close, and three difficulty presets each have their own leaderboard and personal bests.
- Colour tiles that carry a distinct symbol and colour label so colourblind and screen-reader players can tell them apart.
- Shared player IDs, created by typing a name with no password, available to every game and device on the server.
- Automatic save slots on the server: an empty slot starts a game, a used slot continues it, any device can resume, and the most recent device holds the save lock.
- Per-game leaderboards with category filters and personal bests for each player.
- Sound effects with a device-local mute toggle, plus reduced-motion support.
- Packaged self-hosting that others can start with a few commands.
- Recorded sound clips licensed from Wikimedia Commons, with sources and licences credited in the project's sound clip credits.
- Ongoing maintainability and accessibility improvements to saved data, game controls, and sound settings.

Out of scope:

- Public internet hosting, user accounts or passwords, and leaderboards shared across servers.
- Native mobile apps.
- The Survivor Game, which now lives in its own project with its own server and database.
- Undo, shuffle, and helper actions in the Colour Game.
- Manual playtesting and balance tuning, and manual review of every sound clip, which are outside the automated feature scope.

## USE CASE FLOW

```mermaid
flowchart TD
  A[Self-host the dashboard on a local server] --> B[Open it from a phone or laptop browser]
  B --> C[Pick the Number Game, the Block Game, or the Colour Game]
  C --> E[Choose an empty or a used save slot and see the leaderboard and personal bests]
  E -- Empty --> D[Pick an existing player ID or create one with a name]
  D --> F[Start a new game]
  F --> I[Play with touch, mouse, keyboard, or assistive technology]
  E -- Used --> G[Continue on any device, and the latest device holds the save lock]
  G --> I
  E -- Cannot be read --> H[Slot shown as broken and can still be deleted]
  H --> E
  I --> J[Every move saves automatically on the server]
  J --> K[Sounds play, a clearly labelled toggle mutes this device, and motion follows device settings]
  J --> L{Leave or finish the game}
  L -- Leave --> M[Resume later from the save slot list]
  M --> E
  L -- Finish --> N[The result joins the leaderboard and personal bests]
  N --> C
```

Project documents: setup and hosting steps are in [GUIDE.md](GUIDE.md), and sound clip sources and licences are in [apps/web/src/audio/clips/CREDITS.md](apps/web/src/audio/clips/CREDITS.md).
