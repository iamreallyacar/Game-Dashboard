<script lang="ts">
  import { checkContractValue, playerIdSchema } from '@local/game-server-api';
  import { describeError } from '../api/api-request.js';
  import { createPlayer, listPlayerIds } from '../api/game-server-api.js';

  interface Props {
    readonly onPick: (playerId: string) => void;
  }

  const { onPick }: Props = $props();

  let playersRequest = $state(listPlayerIds());
  let newPlayerId = $state('');
  let createError: string | null = $state(null);
  let isCreating = $state(false);

  async function handleCreate(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    createError = null;
    if (!checkContractValue(playerIdSchema, newPlayerId).ok) {
      createError = 'Use 1 to 24 letters, numbers, _, ., -, or single spaces between words.';
      return;
    }
    isCreating = true;
    try {
      onPick(await createPlayer(newPlayerId));
    } catch (error) {
      createError = describeError(error);
    } finally {
      isCreating = false;
    }
  }
</script>

<section class="stack player-picker">
  <h3>Pick your player ID</h3>
  {#await playersRequest}
    <p class="muted">Loading player IDs…</p>
  {:then playerIds}
    {#if playerIds.length === 0}
      <p class="muted">No player IDs yet. Create the first one below.</p>
    {:else}
      <ul class="player-list">
        {#each playerIds as playerId (playerId)}
          <li>
            <button
              type="button"
              class="button"
              onclick={() => {
                onPick(playerId);
              }}>{playerId}</button
            >
          </li>
        {/each}
      </ul>
    {/if}
  {:catch error}
    <p class="error-text" role="alert">Could not load the player IDs: {describeError(error)}</p>
    <div class="button-row">
      <button type="button" class="button" onclick={() => (playersRequest = listPlayerIds())}>
        Try again
      </button>
    </div>
  {/await}

  <form class="stack create-player-form" onsubmit={handleCreate}>
    <label class="field">
      <span>New player ID</span>
      <input type="text" bind:value={newPlayerId} autocomplete="nickname" required />
    </label>
    {#if createError !== null}
      <p class="error-text" role="alert">{createError}</p>
    {/if}
    <div class="button-row">
      <button type="submit" class="button primary" disabled={isCreating}>Create and use</button>
    </div>
  </form>
</section>

<style>
  .player-picker h3 {
    margin-bottom: 0;
  }

  .player-list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .player-list li {
    max-width: 100%;
  }

  .create-player-form {
    padding-top: 0.875rem;
    border-top: 1px solid var(--color-border-subtle);
  }
</style>
