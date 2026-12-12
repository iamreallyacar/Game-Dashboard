<script lang="ts">
  import {
    BOARD_WIDTH,
    COLOUR_DEFINITIONS,
    columnOf,
    rowOf,
    type CellIndex,
    type ColourId,
  } from '@local/colour-game';
  import type { PopEffect } from './pop-effect.js';

  interface Props {
    readonly cells: readonly (ColourId | null)[];
    // Phase 7 reads these props; the Phase 6 stub only declares the approved signature.
    readonly selectedGroup?: readonly CellIndex[];
    readonly refusedIndex?: CellIndex | null;
    readonly popEffects?: readonly PopEffect[];
    readonly reducedMotion?: boolean;
    readonly gameOver?: boolean;
    readonly onSelect?: (index: CellIndex) => void;
  }

  // eslint-disable-next-line svelte/no-unused-props
  const { cells }: Props = $props();

  function describeCell(index: CellIndex): string {
    const row = String(rowOf(index, BOARD_WIDTH) + 1);
    const column = String(columnOf(index, BOARD_WIDTH) + 1);
    return `Empty, row ${row} column ${column}`;
  }
</script>

<div class="board" role="grid" aria-label="Colour Game board">
  {#each cells as colourId, index (index)}
    {#if colourId === null}
      <span class="tile empty" aria-label={describeCell(index)}></span>
    {:else}
      {@const colour = COLOUR_DEFINITIONS[colourId]}
      {@const row = rowOf(index, BOARD_WIDTH) + 1}
      {@const column = columnOf(index, BOARD_WIDTH) + 1}
      <button
        type="button"
        class="tile colour-{colourId}"
        title={colour.name}
        data-colour-name={colour.name}
        aria-label="{colour.name} {colour.symbolLabel}, row {row} column {column}"
      >
        <span aria-hidden="true">{colour.symbol}</span>
      </button>
    {/if}
  {/each}
</div>

<style>
  .board {
    display: grid;
    grid-template-columns: repeat(10, minmax(0, 1fr));
    gap: var(--grid-line, 1px);
    width: 100%;
    max-width: 32rem;
    margin: 0 auto;
    padding: var(--grid-line, 1px);
    border: 1px solid var(--color-border);
    background: var(--color-border);
  }

  .tile {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    padding: 0;
    aspect-ratio: 1;
    border: 0;
    font-size: clamp(0.75rem, 4vw, 1.5rem);
    line-height: 1;
    color: #ffffff;
    text-shadow: 0 1px 1px rgb(0 0 0 / 45%);
    cursor: default;
  }

  .tile.empty {
    background: var(--color-background);
  }

  .tile:focus-visible {
    outline: 2px solid var(--color-text);
    outline-offset: -3px;
  }

  /* The native title attribute is not shown on keyboard focus, so a focused tile gets its own. */
  .tile::after {
    content: attr(data-colour-name);
    position: absolute;
    bottom: calc(100% + 0.25rem);
    left: 50%;
    z-index: 1;
    padding: 0.125rem 0.375rem;
    border-radius: 0.25rem;
    background: var(--color-text);
    color: var(--color-background);
    font-size: 0.75rem;
    white-space: nowrap;
    opacity: 0;
    pointer-events: none;
    transform: translateX(-50%);
  }

  .tile:hover::after,
  .tile:focus-visible::after {
    opacity: 1;
  }

  .colour-red {
    background: #b23a2f;
  }

  .colour-blue {
    background: #2f5fa8;
  }

  .colour-green {
    background: #2f7a45;
  }

  .colour-yellow {
    background: #c9a01a;
  }

  .colour-purple {
    background: #77459b;
  }
</style>
