<script lang="ts">
  import type { ColourId } from '@local/colour-game';

  interface Props {
    readonly colours: readonly ColourId[];
  }

  const { colours }: Props = $props();
</script>

<!-- Phase 6 placeholder: the colour symbols and names arrive with the Phase 7 implementation. -->
<ul class="colour-legend" data-colour-count={colours.length}></ul>
