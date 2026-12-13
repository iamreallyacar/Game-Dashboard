# Game Dashboard

A self-hosted browser dashboard for playing three saved single-player puzzle games on a local network:

- **Number Game** — clear pairs of numbers, use Add Numbers or Reshuffle when stuck, and advance through stages across three difficulty presets.
- **Block Game** — place hands of three shapes to clear full rows and columns and build streaks.
- **Colour Game** — pop connected groups of matching colour tiles (with distinct symbols and colour labels for colourblind and screen-reader accessibility) across three difficulty presets.

## Goal

Give a household or small group one private local-network place to play quick puzzle games without accounts or public hosting. Player names, automatic save slots (with latest-device save locking), leaderboards, and personal bests live on one local server so anyone can start or resume a game from any phone or laptop on the network.

See [REQUIREMENTS.md](REQUIREMENTS.md) for observable user flows and acceptance criteria, [GUIDE.md](GUIDE.md) for Docker/Proxmox hosting and configuration, and [apps/web/src/audio/clips/CREDITS.md](apps/web/src/audio/clips/CREDITS.md) for Wikimedia Commons sound clip licences.

## Running and Verifying

- **Run:** `npm run build && npm start` (or `docker compose up -d --build` — see [GUIDE.md](GUIDE.md)).
- **Verify:** `./verify` (runs no-comments/suppressions check, build, typecheck, lint, format check, Vitest — including release checks — and Playwright acceptance tests).
- **Diagrams:** `./generate_diagrams.py` (regenerates `DIAGRAMS/architecture.md` from source).

## Non-Goals

- Public internet hosting, user accounts or passwords, and leaderboards shared across servers.
- Native mobile apps.
- The Survivor Game (lives in its own project with its own server and database).
- Undo, shuffle, and helper actions in the Colour Game.
