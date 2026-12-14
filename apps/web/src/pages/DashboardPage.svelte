<script lang="ts">
  import type { BrowserGame } from '../games/browser-game.js';
  import { routePath } from '../routing/routes.js';

  interface Props {
    readonly games: readonly BrowserGame[];
  }

  const { games }: Props = $props();
</script>

<h1>Games</h1>
<ul class="game-list">
  {#each games as game (game.id)}
    <li>
      <a class="panel game-card" href={routePath({ page: 'game', gameId: game.id })}>
        <h2>{game.name}</h2>
        <p>{game.description}</p>
      </a>
    </li>
  {/each}
</ul>

<style>
  .game-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr));
    gap: 1rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .game-card {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    height: 100%;
    border-top: 3px solid var(--color-accent);
    color: inherit;
    text-decoration: none;
    transition:
      transform var(--transition-base),
      box-shadow var(--transition-base),
      border-color var(--transition-fast);
  }

  .game-card:hover,
  .game-card:focus-visible {
    border-color: var(--color-accent-border);
    border-top-color: var(--color-accent);
    color: inherit;
    box-shadow: var(--shadow-md);
    transform: translateY(-2px);
  }

  .game-card h2 {
    margin: 0;
    color: var(--color-text);
  }

  .game-card p {
    margin: 0;
    color: var(--color-muted);
  }

  @media (prefers-reduced-motion: reduce) {
    .game-card:hover,
    .game-card:focus-visible {
      transform: none;
    }
  }
</style>
