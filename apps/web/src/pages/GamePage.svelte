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

  /** The empty slot whose new game is being set up, or null when no setup is open. */
  let setupSlotNumber: number | null = $state(null);

  function openPlayPage(slotNumber: number, saveId: string): void {
    navigate(routePath({ page: 'play', gameId: game.id, slotNumber, saveId }));
  }
</script>

<h1>{game.name}</h1>

{#if setupSlotNumber === null}
  <p>{game.description}</p>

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
