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
    <li class={`legend-pill colour-${colour.id}`}>
      <span class="symbol" aria-hidden="true">{colour.symbol}</span>
      <span>{colour.name}</span>
    </li>
  {/each}
</ul>

<style>
  .colour-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .legend-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.2rem 0.65rem 0.2rem 0.25rem;
    border: 1px solid color-mix(in srgb, var(--tile-colour) 35%, var(--color-border));
    border-radius: var(--radius-pill);
    background: var(--color-surface);
    color: var(--color-text);
    font-size: 0.9rem;
    font-weight: 600;
    box-shadow: var(--shadow-xs);
  }

  .symbol {
    display: inline-grid;
    place-items: center;
    width: 1.5rem;
    height: 1.5rem;
    border-radius: var(--radius-pill);
    background: var(--tile-colour);
    color: #ffffff;
    font-size: 0.85rem;
    line-height: 1;
    text-shadow: 0 1px 1px rgb(0 0 0 / 45%);
    box-shadow:
      inset 0 -2px 0 rgb(0 0 0 / 22%),
      inset 0 1px 0 rgb(255 255 255 / 28%);
  }

  .colour-red {
    --tile-colour: var(--color-tile-red);
  }

  .colour-blue {
    --tile-colour: var(--color-tile-blue);
  }

  .colour-green {
    --tile-colour: var(--color-tile-green);
  }

  .colour-yellow {
    --tile-colour: var(--color-tile-yellow);
  }

  .colour-purple {
    --tile-colour: var(--color-tile-purple);
  }
</style>
