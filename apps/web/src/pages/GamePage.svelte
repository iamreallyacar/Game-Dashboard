<script lang="ts">
  import PlayerPicker from '../components/PlayerPicker.svelte';
  import type { BrowserGame } from '../games/browser-game.js';

  interface Props {
    readonly game: BrowserGame;
  }

  const { game }: Props = $props();

  let pickedPlayerId: string | null = $state(null);
</script>

<h1>{game.name}</h1>
<p>{game.description}</p>

<section class="stack">
  <PlayerPicker
    onPick={(playerId: string) => {
      pickedPlayerId = playerId;
    }}
  />
  {#if pickedPlayerId !== null}
    <p>Picked player: <span>{pickedPlayerId}</span></p>
  {/if}
</section>
