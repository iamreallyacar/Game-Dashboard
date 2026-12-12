<script lang="ts">
  import { COLOUR_DEFINITIONS, type ColourId } from '@local/colour-game';

  interface Props {
    readonly colours: readonly ColourId[];
  }

  const { colours }: Props = $props();
</script>

<ul class="colour-legend">
  {#each colours as colourId (colourId)}
    {@const colour = COLOUR_DEFINITIONS[colourId]}
    <li>
      <span class="symbol" aria-hidden="true">{colour.symbol}</span>
      <span>{colour.name}</span>
    </li>
  {/each}
</ul>

<style>
  .colour-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .colour-legend li {
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }

  .symbol {
    font-size: 1.1rem;
  }
</style>
