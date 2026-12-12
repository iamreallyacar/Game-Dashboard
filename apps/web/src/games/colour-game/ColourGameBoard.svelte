<script lang="ts">
  import type { ColourId } from '@local/colour-game';

  interface Props {
    readonly cells: readonly ColourId[];
  }

  const { cells }: Props = $props();
</script>

<!-- Phase 6 placeholder: the 10 by 10 tile grid arrives with the Phase 7 implementation. -->
<div class="board" role="img" aria-label="Colour Game board" data-tile-count={cells.length}></div>
