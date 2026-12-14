<script lang="ts">
  import { describeError } from '../api/api-request.js';
  import { listHighScores } from '../api/game-server-api.js';
  import type { BrowserGame } from '../games/browser-game.js';
  import { describeResultDetails, formatResultDate } from './format-game-result.js';

  interface Props {
    readonly game: BrowserGame;
    readonly category: string | null;
  }

  const { game, category }: Props = $props();

  const highScoresRequest = $derived(listHighScores(game.id, category));
</script>

{#await highScoresRequest}
  <p class="muted">Loading high scores…</p>
{:then highScores}
  {#if highScores.length === 0}
    <p class="muted">No finished games yet.</p>
  {:else}
    <div class="table-scroll">
      <table class="data-table">
        <thead>
          <tr>
            <th scope="col">Rank</th>
            <th scope="col">Player</th>
            <th scope="col">Score</th>
            <th scope="col">Details</th>
            <th scope="col">Date</th>
          </tr>
        </thead>
        <tbody>
          {#each highScores as result, index (index)}
            <tr>
              <td class="rank-cell">{index + 1}</td>
              <td>{result.playerId}</td>
              <td class="score-cell">{result.score}</td>
              <td>{describeResultDetails(game, result)}</td>
              <td class="date-cell">{formatResultDate(result.finishedAt)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
{:catch error}
  <p class="error-text" role="alert">Could not load the high scores: {describeError(error)}</p>
{/await}

<style>
  .rank-cell {
    color: var(--color-muted);
    font-weight: 600;
    width: 1%;
    white-space: nowrap;
  }

  .score-cell {
    font-weight: 700;
  }

  .date-cell {
    color: var(--color-muted);
  }

  @media (min-width: 40rem) {
    .score-cell,
    .date-cell {
      white-space: nowrap;
    }
  }
</style>
