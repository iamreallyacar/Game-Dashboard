<script lang="ts">
  import { onDestroy, type Component } from 'svelte';
  import { ApiError, describeError } from '../api/api-request.js';
  import type { OpenedSave } from '@local/game-server-api';
  import { openSave, sendMove, type SaveAddress } from '../api/game-server-api.js';
  import SaveGoneNotice from '../components/SaveGoneNotice.svelte';
  import SaveStatusBanner from '../components/SaveStatusBanner.svelte';
  import type { PlayScreenProps, SavedBrowserGame } from '../games/browser-game.js';
  import { routePath } from '../routing/routes.js';
  import { MoveSync, type SaveStatus } from '../saving/move-sync.js';

  interface Props {
    readonly game: SavedBrowserGame;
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
  // Every open gets a number, so an earlier answer that arrives late cannot replace a newer one.
  let latestOpenSequence = 0;

  /** Loads the save from the server, which also locks it to this device (PS-18). */
  async function openGame(): Promise<OpenedGame | null> {
    const sequence = ++latestOpenSequence;
    currentSync?.stop();
    currentSync = null;
    saveStatus = { kind: 'saved' };
    const [save, PlayScreen] = await Promise.all([openSave(saveAddress), game.loadPlayScreen()]);
    if (sequence !== latestOpenSequence) {
      return null;
    }
    // Made after the open answer, because the first move is numbered from the save's move count.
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

  // Leaving through a link inside the app does not unload the page, so there is no leave warning.
  // The moves still queued are sent anyway, so they are not lost.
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
  <p>Loading slot {slotNumber}…</p>
{:then opened}
  {#if opened !== null}
    {@const { save, sync, PlayScreen } = opened}
    <div class="stack">
      <p class="muted">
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
    <div class="stack" role="alert">
      <h1>This game is over</h1>
      <SaveGoneNotice
        gameId={game.id}
        message="The game this page was showing in slot {slotNumber} has ended or was deleted, or a new game has taken the slot."
      />
    </div>
  {:else}
    <p class="error-text" role="alert">Could not load slot {slotNumber}: {describeError(error)}</p>
    <div class="button-row">
      <button type="button" class="button primary" onclick={() => (openRequest = openGame())}>
        Try again
      </button>
      <a class="button" href={routePath({ page: 'game', gameId: game.id })}>Save Slots</a>
    </div>
  {/if}
{/await}
