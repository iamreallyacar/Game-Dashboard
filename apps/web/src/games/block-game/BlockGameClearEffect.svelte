<script lang="ts">
  import PointsPopUp from '../../components/PointsPopUp.svelte';
  import type { ClearEffect } from './clear-effect.js';

  interface Props {
    readonly effect: ClearEffect;
    readonly reducedMotion: boolean;
  }

  const { effect, reducedMotion }: Props = $props();
</script>

{#each effect.clearedCells as cell (`${String(cell.row)}-${String(cell.column)}`)}
  <span
    class={`over-cell ${reducedMotion ? 'static-highlight' : 'flash'}`}
    data-reduced-motion={reducedMotion}
    style:--row={cell.row}
    style:--column={cell.column}
  ></span>
{/each}
<span class="over-cell" style:--row={effect.pointsAt.row} style:--column={effect.pointsAt.column}>
  <PointsPopUp
    pointsEarned={effect.pointsEarned}
    cheerWords={effect.cheerWords}
    textCellShare={0.7}
    riseCells={2}
  />
</span>

<style>
  .over-cell {
    --cell-pitch: calc((100cqi + var(--grid-line)) / var(--board-size));
    position: absolute;
    left: calc((var(--column) + 0.5) * var(--cell-pitch));
    top: calc((var(--row) + 0.5) * var(--cell-pitch));
    translate: -50% -50%;
    pointer-events: none;
  }

  .flash {
    width: var(--cell-pitch);
    aspect-ratio: 1;
    border-radius: 3px;
    background: var(--color-hint);
    box-shadow: 0 0 0 2px var(--color-hint-border);
    opacity: 0;
    animation: flash 0.45s ease-out;
  }

  @keyframes flash {
    from {
      scale: 1;
      opacity: 1;
    }
    to {
      scale: 0.3;
      opacity: 0;
    }
  }

  .static-highlight {
    width: var(--cell-pitch);
    aspect-ratio: 1;
    border-radius: 3px;
    background: var(--color-hint);
    box-shadow: 0 0 0 2px var(--color-hint-border);
    animation: fade 0.45s ease-out;
  }

  @media (prefers-reduced-motion: reduce) {
    .flash {
      animation-name: fade;
    }
  }

  @keyframes fade {
    15% {
      opacity: 1;
    }
  }
</style>
