<script lang="ts">
  import PointsPopUp from '../../components/PointsPopUp.svelte';
  import type { BoardPosition } from '../board-position.js';
  import { numberPopUpRiseCells, type MatchEffect } from './number-game-ui.js';

  interface Props {
    readonly effect: MatchEffect;
    readonly reducedMotion: boolean;
  }

  const { effect, reducedMotion }: Props = $props();

  const effectCells: readonly BoardPosition[] = $derived([effect.firstCell, effect.secondCell]);
</script>

{#each effectCells as cell, effectIndex (effectIndex)}
  {#if reducedMotion}
    <span
      class="over-cell static-highlight"
      style:--row={cell.row}
      style:--column={cell.column}
      aria-hidden="true"
    ></span>
  {:else}
    <span
      class="over-cell burst"
      style:--row={cell.row}
      style:--column={cell.column}
      aria-hidden="true"
    ></span>
  {/if}
{/each}
<span
  class="over-cell pop-up-anchor"
  style:--row={effect.secondCell.row}
  style:--column={effect.secondCell.column}
>
  <PointsPopUp
    pointsEarned={effect.pointsEarned}
    cheerWords={effect.cheerWords}
    curseWords={effect.curseWords ?? null}
    textCellShare={0.5}
    riseCells={numberPopUpRiseCells(effect.secondCell.row)}
  />
</span>
