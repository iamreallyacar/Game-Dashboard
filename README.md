# Game Dashboard

## Project overview

- Title: Game Dashboard
- Description: A small self-hosted game dashboard that runs on a home server (such as a Proxmox VM or container) and is played from a phone or laptop browser on the local network. The dashboard has two games: the Number Game, a grid puzzle where you clear pairs of numbers, and the Block Game, a grid puzzle where you place shapes to fill and clear rows and columns.
- Stack: TypeScript (strict), Svelte with Vite, Node.js with Fastify, SQLite, Docker compose

## Purpose

- Primary: host the game dashboard on a local Proxmox server and play its games from a phone or laptop browser.
- Secondary: publish the project as a git repository that anyone can clone and host on their own server with minimal setup.
- Ongoing: keep the dashboard easy to grow with more saved games.

## Scope

In scope:

- A web dashboard that lists the available games.
- The Number Game and the Block Game, playable with touch and mouse.
- Hosting on a single local server, packaged so others can self-host it.
- Sound clips from Wikimedia Commons under CC BY-SA, CC BY, CC0, and public domain terms, credited in `apps/web/src/audio/clips/CREDITS.md`.

Out of scope for now:

- Public internet hosting, passwords, and online leaderboards shared beyond your own server.
- Native mobile apps.
- The Survivor Game. It now lives in its own project, with its own server and database.

Setup steps are in `GUIDE.md`, and how the code is organised is in `ARCHITECTURE.md`.
