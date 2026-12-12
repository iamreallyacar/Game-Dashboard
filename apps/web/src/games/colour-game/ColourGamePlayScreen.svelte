<script lang="ts">
  import type { PlayScreenProps } from '../browser-game.js';

  const { storedState }: PlayScreenProps = $props();
</script>

<!-- Phase 6 placeholder: the saved board, score, tiles left, difficulty, and legend arrive with
     the Phase 7 implementation. -->
<div class="colour-play" data-state-present={storedState !== undefined}>
  <p>Colour Game play screen is not available yet.</p>
</div>
