<script lang="ts">
  import { describeError } from '../api/api-request.js';
  import type { SlotListing } from '@local/game-server-api';
  import { deleteSave, listSlots } from '../api/game-server-api.js';
  import type { BrowserGame } from '../games/browser-game.js';

  interface Props {
    readonly game: BrowserGame;
    readonly onPickEmptySlot: (slotNumber: number) => void;
    readonly onPickSave: (slotNumber: number, saveId: string) => void;
  }

  const { game, onPickEmptySlot, onPickSave }: Props = $props();

  function loadSlots(): Promise<readonly SlotListing[]> {
    return listSlots(game.id);
  }

  let slotsRequest = $state(loadSlots());
  let deleteError: string | null = $state(null);

  function formatPlayedAt(isoDate: string): string {
    return new Date(isoDate).toLocaleString();
  }

  async function handleDelete(slotNumber: number, saveId: string): Promise<void> {
    if (!window.confirm(`Delete the save in slot ${String(slotNumber)}? This cannot be undone.`)) {
      return;
    }
    deleteError = null;
    try {
      await deleteSave({ gameId: game.id, slotNumber, saveId });
    } catch (error) {
      deleteError = describeError(error);
    }
    slotsRequest = loadSlots();
  }
</script>

{#if deleteError !== null}
  <p class="error-text" role="alert">Could not delete the save: {deleteError}</p>
{/if}

{#await slotsRequest}
  <p class="muted">Loading save slots…</p>
{:then slots}
  <ul class="slot-list">
    {#each slots as slot (slot.slotNumber)}
      {@const slotState =
        slot.save === null ? 'empty' : 'broken' in slot.save ? 'broken' : 'active'}
      <li
        class="panel slot"
        class:slot-empty={slotState === 'empty'}
        class:slot-active={slotState === 'active'}
        class:slot-broken={slotState === 'broken'}
      >
        <h3>Slot {slot.slotNumber}</h3>
        {#if slot.save === null}
          <p class="muted slot-empty-label">Empty</p>
          <div class="button-row slot-actions">
            <button
              type="button"
              class="button"
              onclick={() => {
                onPickEmptySlot(slot.slotNumber);
              }}
            >
              New Game
            </button>
          </div>
        {:else}
          {@const saveId = slot.save.saveId}
          <dl class="slot-details">
            <dt>Player</dt>
            <dd>{slot.save.playerId}</dd>
            {#if 'broken' in slot.save}
              <dt>State</dt>
              <dd class="error-text">This save is broken and cannot be continued.</dd>
            {:else}
              <dt>Score</dt>
              <dd>{slot.save.summary.score}</dd>
              {#each game.describeDetails(slot.save.summary.details, slot.save.summary.category) as field (field.label)}
                <dt>{field.label}</dt>
                <dd>{field.value}</dd>
              {/each}
            {/if}
            <dt>Last played</dt>
            <dd>{formatPlayedAt(slot.save.lastPlayedAt)}</dd>
          </dl>
          <div class="button-row slot-actions">
            {#if !('broken' in slot.save)}
              <button
                type="button"
                class="button primary"
                onclick={() => {
                  onPickSave(slot.slotNumber, saveId);
                }}
              >
                Continue
              </button>
            {/if}
            <button
              type="button"
              class="button danger"
              onclick={() => handleDelete(slot.slotNumber, saveId)}
            >
              Delete
            </button>
          </div>
        {/if}
      </li>
    {/each}
  </ul>
{:catch error}
  <p class="error-text" role="alert">Could not load the save slots: {describeError(error)}</p>
  <div class="button-row">
    <button type="button" class="button" onclick={() => (slotsRequest = loadSlots())}
      >Try again</button
    >
  </div>
{/await}

<style>
  .slot-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr));
    gap: 0.875rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .slot {
    display: flex;
    flex-direction: column;
  }

  .slot h3 {
    margin: 0 0 0.5rem;
  }

  .slot-empty {
    border-style: dashed;
    background: var(--color-surface-recessed);
    box-shadow: none;
  }

  .slot-empty-label {
    margin: 0 0 0.875rem;
  }

  .slot-active {
    border-top: 3px solid var(--color-accent);
  }

  .slot-broken {
    border-color: var(--color-error-border);
    border-top: 3px solid var(--color-error);
    background: var(--color-error-surface);
    box-shadow: none;
  }

  .slot-details {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.3rem 0.75rem;
    margin: 0 0 0.875rem;
    font-size: 0.95rem;
    font-variant-numeric: tabular-nums;
  }

  .slot-details dt {
    color: var(--color-muted);
  }

  .slot-details dd {
    margin: 0;
    overflow-wrap: anywhere;
  }

  .slot-actions {
    margin-top: auto;
  }
</style>
