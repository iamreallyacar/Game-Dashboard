<script lang="ts">
  import PointsPopUp from '../../components/PointsPopUp.svelte';
  import type { BoardPosition } from '../board-position.js';
  import type { MatchEffect } from './match-effect.js';

  interface Props {
    readonly effect: MatchEffect;
    readonly reducedMotion: boolean;
  }

  const { effect, reducedMotion }: Props = $props();

  const effectCells: readonly BoardPosition[] = $derived([effect.firstCell, effect.secondCell]);
</script>

<!-- Placed over the board cells, which must be its nearest size container (NG-30). -->
{#each effectCells as cell, effectIndex (effectIndex)}
  {#if reducedMotion}
    <span
      class="over-cell static-highlight"
      style:--row={cell.row}
      style:--column={cell.column}
      aria-hidden="true"
    ></span>
  {:else}
    <span class="over-cell burst" style:--row={cell.row} style:--column={cell.column}></span>
  {/if}
{/each}
<span
  class="over-cell"
  style:--row={effect.secondCell.row}
  style:--column={effect.secondCell.column}
>
  <PointsPopUp
    pointsEarned={effect.pointsEarned}
    cheerWords={effect.cheerWords}
    textCellShare={0.5}
    riseCells={1.5}
  />
</span>

<style>
  .over-cell {
    /* The distance from one cell to the next: the board width plus the grid lines between
       cells, shared out between the columns. */
    --cell-pitch: calc((100cqi + var(--grid-line)) / var(--board-width));
    position: absolute;
    left: calc((var(--column) + 0.5) * var(--cell-pitch));
    top: calc((var(--row) + 0.5) * var(--cell-pitch));
    translate: -50% -50%;
    pointer-events: none;
  }

  .burst {
    width: var(--cell-pitch);
    aspect-ratio: 1;
    border: 3px solid var(--color-accent);
    border-radius: 50%;
    opacity: 0;
    animation: burst 0.5s ease-out;
  }

  @keyframes burst {
    from {
      scale: 0.4;
      opacity: 1;
    }
    to {
      scale: 1.6;
      opacity: 0;
    }
  }

  /* Without movement both cleared cells keep a still highlight for the effect's time (PL-20). */
  .static-highlight {
    width: var(--cell-pitch);
    aspect-ratio: 1;
    border: 3px solid var(--color-accent);
    border-radius: 8%;
    background: color-mix(in srgb, var(--color-accent) 25%, transparent);
  }

  /* A device setting that changes between renders still leaves the bursts out (PL-20). */
  @media (prefers-reduced-motion: reduce) {
    .burst {
      display: none;
    }
  }
</style>
