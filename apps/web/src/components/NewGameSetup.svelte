<script lang="ts">
  import type { OpenedSave } from '@local/game-server-api';
  import type { Component } from 'svelte';
  import { describeError } from '../api/api-request.js';
  import { startGame } from '../api/game-server-api.js';
  import type { BrowserGame, NewGameOptionsFormProps } from '../games/browser-game.js';
  import PlayerPicker from './PlayerPicker.svelte';

  interface Props {
    readonly game: BrowserGame;
    readonly slotNumber: number;
    readonly onStarted: (saveId: string) => void;
    readonly onCancel: () => void;
  }

  const { game, slotNumber, onStarted, onCancel }: Props = $props();

  type Step =
    | { readonly kind: 'player' }
    | { readonly kind: 'options'; readonly playerId: string }
    | { readonly kind: 'starting'; readonly playerId: string };

  let step: Step = $state({ kind: 'player' });
  let startError: string | null = $state(null);

  function loadOptionsForm(): Promise<Component<NewGameOptionsFormProps>> {
    return game.loadNewGameOptionsForm();
  }

  let optionsFormRequest: Promise<Component<NewGameOptionsFormProps>> | null = $state(null);

  function pickPlayer(playerId: string): void {
    startError = null;
    optionsFormRequest = loadOptionsForm();
    step = { kind: 'options', playerId };
  }

  async function handleOptions(playerId: string, options: unknown): Promise<void> {
    step = { kind: 'starting', playerId };
    startError = null;
    let startedSave: OpenedSave;
    try {
      startedSave = await startGame({ gameId: game.id, slotNumber, playerId, options });
    } catch (error) {
      startError = describeError(error);
      step = { kind: 'options', playerId };
      return;
    }
    onStarted(startedSave.saveId);
  }
</script>

<section class="panel stack setup-panel">
  {#if startError !== null}
    <p class="error-text" role="alert">Could not start the game: {startError}</p>
  {/if}

  {#if step.kind === 'player'}
    <h2>New game in slot {slotNumber}</h2>
    <PlayerPicker onPick={pickPlayer} />
  {:else if step.kind === 'options'}
    {@const playerId = step.playerId}
    <h2>New game in slot {slotNumber} for {playerId}</h2>
    {#if optionsFormRequest === null}
      <p class="muted">Loading the options…</p>
    {:else}
      {#await optionsFormRequest}
        <p class="muted">Loading the options…</p>
      {:then NewGameOptionsForm}
        <NewGameOptionsForm
          onSubmit={(options: unknown) => {
            void handleOptions(playerId, options);
          }}
        />
      {:catch error}
        <p class="error-text" role="alert">Could not load the options: {describeError(error)}</p>
        <div class="button-row">
          <button
            type="button"
            class="button primary"
            onclick={() => (optionsFormRequest = loadOptionsForm())}
          >
            Try again
          </button>
        </div>
      {/await}
    {/if}
  {:else}
    <p class="muted">Starting the game in slot {slotNumber}…</p>
  {/if}

  {#if step.kind !== 'starting'}
    <div class="button-row setup-nav">
      {#if step.kind === 'options'}
        <button
          type="button"
          class="button"
          onclick={() => {
            startError = null;
            step = { kind: 'player' };
          }}
        >
          Pick another player
        </button>
      {/if}
      <button type="button" class="button" onclick={onCancel}>Back to save slots</button>
    </div>
  {/if}
</section>

<style>
  .setup-panel {
    gap: 1rem;
  }

  .setup-panel h2 {
    margin-bottom: 0;
  }

  .setup-nav {
    padding-top: 0.75rem;
    border-top: 1px solid var(--color-border-subtle);
  }
</style>
