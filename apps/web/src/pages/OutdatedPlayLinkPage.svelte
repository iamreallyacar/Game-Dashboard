<script lang="ts">
  import SaveGoneNotice from '../components/SaveGoneNotice.svelte';
  import type { BrowserGame } from '../games/browser-game.js';

  interface Props {
    readonly game: BrowserGame;
  }

  const { game }: Props = $props();
</script>

<section class="panel stack" role="alert">
  <h1>This link no longer opens a game</h1>
  <SaveGoneNotice
    gameId={game.id}
    message="This is an older {game.name} link that does not say which game it belongs to. Pick your game from the save slots, or start a new one in an empty slot."
  />
</section>
