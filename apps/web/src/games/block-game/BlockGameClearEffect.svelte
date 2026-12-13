<script lang="ts">
  import PointsPopUp from '../../components/PointsPopUp.svelte';
  import type { ClearEffect } from './block-game-ui.js';

  interface Props {
    readonly effect: ClearEffect;
    readonly reducedMotion: boolean;
  }

  const { effect, reducedMotion }: Props = $props();
</script>

{#each effect.clearedCells as cell (`${String(cell.row)}-${String(cell.column)}`)}
  <span
    class={`over-cell ${reducedMotion ? 'static-highlight' : 'flash'}`}
    style:--row={cell.row}
    style:--column={cell.column}
    aria-hidden="true"
  ></span>
{/each}
<span
  class="over-cell pop-up-anchor"
  style:--row={effect.pointsAt.row}
  style:--column={effect.pointsAt.column}
>
  <PointsPopUp
    pointsEarned={effect.pointsEarned}
    cheerWords={effect.cheerWords}
    curseWords={effect.curseWords ?? null}
    textCellShare={0.7}
    riseCells={2}
  />
</span>

<style>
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

  .over-cell.static-highlight {
    border: 0;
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
