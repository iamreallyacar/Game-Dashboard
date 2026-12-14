<script lang="ts">
  import { onDestroy, type Component } from 'svelte';
  import { ApiError, describeError } from '../api/api-request.js';
  import type { OpenedSave } from '@local/game-server-api';
  import { openSave, sendMove, type SaveAddress } from '../api/game-server-api.js';
  import SaveGoneNotice from '../components/SaveGoneNotice.svelte';
  import SaveStatusBanner from '../components/SaveStatusBanner.svelte';
  import type { BrowserGame, PlayScreenProps } from '../games/browser-game.js';
  import { routePath } from '../routing/routes.js';
  import { MoveSync, type SaveStatus } from '../saving/move-sync.js';

  interface Props {
    readonly game: BrowserGame;
    readonly slotNumber: number;
    readonly saveId: string;
  }

  const { game, slotNumber, saveId }: Props = $props();
  const saveAddress: SaveAddress = $derived({ gameId: game.id, slotNumber, saveId });

  interface OpenedGame {
    readonly save: OpenedSave;
    readonly sync: MoveSync;
    readonly PlayScreen: Component<PlayScreenProps>;
  }

  let saveStatus = $state<SaveStatus>({ kind: 'saved' });
  let currentSync: MoveSync | null = null;
  let openRequestSequence = 0;

  async function openGame(): Promise<OpenedGame | null> {
    const sequence = ++openRequestSequence;
    currentSync?.stop();
    currentSync = null;
    saveStatus = { kind: 'saved' };
    const [save, PlayScreen] = await Promise.all([openSave(saveAddress), game.loadPlayScreen()]);
    if (sequence !== openRequestSequence) {
      return null;
    }
    const sync = new MoveSync(
      (move, moveNumber) => sendMove(saveAddress, move, moveNumber),
      save.moveCount,
      (status) => {
        saveStatus = status;
      },
    );
    currentSync = sync;
    return { save, sync, PlayScreen };
  }

  let openRequest = $state(openGame());
  const savingStopped = $derived(
    saveStatus.kind === 'opened-elsewhere' ||
      saveStatus.kind === 'save-gone' ||
      saveStatus.kind === 'out-of-sync',
  );

  function isSaveGone(error: unknown): boolean {
    return error instanceof ApiError && error.errorCode === 'save-gone';
  }

  onDestroy(() => {
    currentSync?.finishPendingMoves();
  });

  function warnAboutUnsavedMoves(event: BeforeUnloadEvent): void {
    if (currentSync?.hasUnsavedMoves === true) {
      event.preventDefault();
    }
  }
</script>

<svelte:window onbeforeunload={warnAboutUnsavedMoves} />

{#await openRequest}
  <p class="muted">Loading slot {slotNumber}…</p>
{:then opened}
  {#if opened !== null}
    {@const { save, sync, PlayScreen } = opened}
    <div class="play-page stack">
      <p class="play-meta">
        {game.name}, slot {save.slotNumber}, played by {save.playerId}
      </p>
      <SaveStatusBanner
        status={saveStatus}
        gameId={game.id}
        onReload={() => (openRequest = openGame())}
      />
      <div inert={savingStopped}>
        <PlayScreen
          storedState={save.state}
          saveMove={(move, options) => {
            sync.saveMove(move, options);
          }}
          newGamePath={routePath({ page: 'game', gameId: game.id })}
          dashboardPath={routePath({ page: 'dashboard' })}
        />
      </div>
    </div>
  {/if}
{:catch error}
  {#if isSaveGone(error)}
    <section class="panel stack" role="alert">
      <h1>This game is over</h1>
      <SaveGoneNotice
        gameId={game.id}
        message="The game this page was showing in slot {slotNumber} has ended or was deleted, or a new game has taken the slot."
      />
    </section>
  {:else}
    <section class="panel stack" role="alert">
      <p class="error-text">Could not load slot {slotNumber}: {describeError(error)}</p>
      <div class="button-row">
        <button type="button" class="button primary" onclick={() => (openRequest = openGame())}>
          Try again
        </button>
        <a class="button" href={routePath({ page: 'game', gameId: game.id })}>Save Slots</a>
      </div>
    </section>
  {/if}
{/await}

<style>
  .play-page {
    gap: 0.75rem;
  }

  .play-meta {
    align-self: flex-start;
    max-width: 100%;
    margin: 0;
    padding: 0.35rem 0.7rem;
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-md);
    background: var(--color-surface-subtle);
    color: var(--color-muted);
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1.35;
  }
</style>
