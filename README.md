# Game Dashboard

A self-hosted browser dashboard for playing three saved single-player puzzle games on a local network:

- **Number Game** — clear pairs of numbers, use Add Numbers or Reshuffle when stuck, and advance through stages across three difficulty presets.
- **Block Game** — place hands of three shapes to clear full rows and columns and build streaks.
- **Colour Game** — pop connected groups of matching colour tiles (with distinct symbols and colour labels for colourblind and screen-reader accessibility) across three difficulty presets.

## Goal

Give a household or small group one private local-network place to play quick puzzle games without accounts or public hosting. Player names, automatic save slots (with latest-device save locking), leaderboards, and personal bests live on one local server so anyone can start or resume a game from any phone or laptop on the network.

See [REQUIREMENTS.md](REQUIREMENTS.md) for observable user flows, acceptance criteria, and Non-Goals, [GUIDE.md](GUIDE.md) for Docker/Proxmox hosting and configuration, and [apps/web/src/audio/clips/CREDITS.md](apps/web/src/audio/clips/CREDITS.md) for Wikimedia Commons sound clip licences.

## Running and Verifying

- **Playtest locally:** `./play` (or `npm run play`) — builds the app, starts the server, and opens it in your browser. Pass `--fresh` to wipe local playtest data first.
- **Run (self-hosted):** `npm run build && npm start` (or `docker compose up -d --build` — see [GUIDE.md](GUIDE.md)).
- **Verify:** `./verify` (runs no-comments/suppressions check, circular-import/boundary check via `./xray --check`, build, typecheck, lint, format check, Vitest — including release checks — and Playwright acceptance tests).
- **Diagrams:** `./generate_diagrams.py` (regenerates `DIAGRAMS/architecture.md` from source).
- **X-Ray:** `./xray` (read-only structural report: coupling, complexity, churn/co-change, non-table clones, and dead files/exports).
