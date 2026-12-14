<script lang="ts">
  import GameLeaderboard from '../components/GameLeaderboard.svelte';
  import NewGameSetup from '../components/NewGameSetup.svelte';
  import SaveSlotList from '../components/SaveSlotList.svelte';
  import type { BrowserGame } from '../games/browser-game.js';
  import { navigate } from '../routing/router.js';
  import { routePath } from '../routing/routes.js';

  interface Props {
    readonly game: BrowserGame;
  }

  const { game }: Props = $props();

  let setupSlotNumber: number | null = $state(null);

  function openPlayPage(slotNumber: number, saveId: string): void {
    navigate(routePath({ page: 'play', gameId: game.id, slotNumber, saveId }));
  }
</script>

<div class="game-page stack">
  <div class="game-heading">
    <h1>{game.name}</h1>
    {#if setupSlotNumber === null}
      <p class="muted">{game.description}</p>
    {/if}
  </div>

  {#if setupSlotNumber === null}
    <GameLeaderboard {game} />

    <section class="stack">
      <h2>Save slots</h2>
      <SaveSlotList
        {game}
        onPickEmptySlot={(slotNumber: number) => {
          setupSlotNumber = slotNumber;
        }}
        onPickSave={openPlayPage}
      />
    </section>
  {:else}
    {@const slotNumber = setupSlotNumber}
    <NewGameSetup
      {game}
      {slotNumber}
      onStarted={(saveId: string) => {
        openPlayPage(slotNumber, saveId);
      }}
      onCancel={() => {
        setupSlotNumber = null;
      }}
    />
  {/if}
</div>

<style>
  .game-page {
    gap: 1.25rem;
  }

  .game-heading h1 {
    margin-bottom: 0.25rem;
  }
</style>
