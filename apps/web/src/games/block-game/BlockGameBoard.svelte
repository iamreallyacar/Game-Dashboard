<script lang="ts">
  import {
    BOARD_SIZE,
    columnOf,
    rowOf,
    type BoardCell,
    type CellIndex,
    type ShapeColour,
  } from '@local/block-game';
  import { BOARD_GRID_LINE_PX } from '../../components/board-grid-line.js';
  import PointsPopUp from '../../components/PointsPopUp.svelte';
  import type { BoardCurseEffect, BoardPosition } from '../board-position.js';
  import { BLOCK_COLOURS, type ClearEffect } from './block-game-ui.js';
  import { describeDestination } from './block-game-selection.js';
  import BlockGameClearEffect from './BlockGameClearEffect.svelte';
  import type { PlacementPreview } from './placement-preview.js';

  interface Props {
    readonly cells: readonly BoardCell[];
    readonly preview: PlacementPreview | null;
    readonly previewColour: ShapeColour | null;
    readonly clearEffects: readonly ClearEffect[];
    readonly curseEffects?: readonly BoardCurseEffect[];
    readonly selecting: boolean;
    readonly reducedMotion: boolean;
    readonly onPreviewCell: (position: BoardPosition | null) => void;
    readonly onChooseCell: (position: BoardPosition) => void;
    boardElement?: HTMLElement | undefined;
  }

  let {
    cells,
    preview,
    previewColour,
    clearEffects,
    curseEffects = [],
    selecting,
    reducedMotion,
    onPreviewCell,
    onChooseCell,
    boardElement = $bindable(),
  }: Props = $props();

  const coveredCells: ReadonlySet<CellIndex> = $derived(new Set(preview?.coveredCellIndexes));
  const clearingCells: ReadonlySet<CellIndex> = $derived(new Set(preview?.clearingCellIndexes));
  const previewFits = $derived(preview?.fits === true);
  const filledCount = $derived(cells.filter((cell) => cell !== null).length);
  const boardName = $derived(
    `Board, ${String(BOARD_SIZE)} by ${String(BOARD_SIZE)}, ${String(filledCount)} cells filled`,
  );

  function positionOf(index: CellIndex): BoardPosition {
    return { row: rowOf(index), column: columnOf(index) };
  }

  function cellClasses(index: CellIndex): string[] {
    const names = ['cell'];
    if (cells[index] !== null) {
      names.push('filled');
    }
    if (coveredCells.has(index)) {
      names.push(previewFits ? 'ghost' : 'blocked');
    }
    if (clearingCells.has(index)) {
      names.push('clearing');
    }
    return names;
  }

  function handleCellKeyDown(position: BoardPosition, event: KeyboardEvent): void {
    if (event.repeat || (event.key !== 'Enter' && event.key !== ' ')) {
      return;
    }
    event.preventDefault();
    onChooseCell(position);
  }
</script>

<div
  class="board board-frame"
  style:--board-size={BOARD_SIZE}
  style:--grid-line={`${String(BOARD_GRID_LINE_PX)}px`}
  bind:this={boardElement}
  role={selecting ? 'group' : 'img'}
  aria-label={boardName}
  onpointerleave={() => {
    onPreviewCell(null);
  }}
  onfocusout={() => {
    onPreviewCell(null);
  }}
>
  {#each cells as cell, index (index)}
    {#if selecting}
      {@const position = positionOf(index)}
      <button
        type="button"
        class={cellClasses(index).join(' ')}
        style:--block-colour={cell === null ? null : BLOCK_COLOURS[cell]}
        style:--ghost-colour={previewColour === null ? null : BLOCK_COLOURS[previewColour]}
        aria-label={describeDestination(position)}
        onfocus={() => {
          onPreviewCell(position);
        }}
        onmouseenter={() => {
          onPreviewCell(position);
        }}
        onclick={() => {
          onChooseCell(position);
        }}
        onkeydown={(event) => {
          handleCellKeyDown(position, event);
        }}
      ></button>
    {:else}
      <span
        class={cellClasses(index).join(' ')}
        aria-hidden="true"
        style:--block-colour={cell === null ? null : BLOCK_COLOURS[cell]}
        style:--ghost-colour={previewColour === null ? null : BLOCK_COLOURS[previewColour]}
      ></span>
    {/if}
  {/each}
  {#each clearEffects as effect (effect.id)}
    <BlockGameClearEffect {effect} {reducedMotion} />
  {/each}
  {#each curseEffects as curse (curse.id)}
    <span
      class="over-cell pop-up-anchor"
      style:--row={curse.position.row}
      style:--column={curse.position.column}
    >
      <PointsPopUp curseWords={curse.words} textCellShare={0.7} riseCells={2} />
    </span>
  {/each}
</div>

<style>
  .board {
    position: relative;
    container-type: inline-size;
    display: grid;
    grid-template-columns: repeat(var(--board-size), minmax(0, 1fr));
    gap: var(--grid-line);
    width: min(100%, 30rem, 58svh);
    margin: 0 auto;
    border: 1px solid var(--color-border);
    background: var(--color-border);
    user-select: none;
  }

  .cell {
    aspect-ratio: 1;
    padding: 0;
    border: 0;
    background: var(--color-surface);
    font: inherit;
  }

  button.cell {
    cursor: pointer;
    touch-action: manipulation;
  }

  @media (hover: hover) {
    button.cell:hover:not(.filled, .ghost, .blocked) {
      background: var(--color-surface-subtle);
    }
  }

  button.cell:focus-visible {
    outline: 2px solid var(--color-text);
    outline-offset: -2px;
  }

  .cell.filled {
    border-radius: 3px;
    background: var(--block-colour);
    box-shadow:
      inset 0 -3px 0 rgb(0 0 0 / 22%),
      inset 0 2px 0 rgb(255 255 255 / 30%);
  }

  .cell:nth-child(1) {
    border-top-left-radius: calc(var(--radius-md) - 1px);
  }

  .cell:nth-child(10) {
    border-top-right-radius: calc(var(--radius-md) - 1px);
  }

  .cell:nth-child(91) {
    border-bottom-left-radius: calc(var(--radius-md) - 1px);
  }

  .cell:nth-child(100) {
    border-bottom-right-radius: calc(var(--radius-md) - 1px);
  }

  .cell.ghost {
    background: color-mix(in srgb, var(--ghost-colour) 45%, var(--color-surface));
    box-shadow: inset 0 0 0 2px var(--ghost-colour);
  }

  .cell.blocked {
    background: repeating-linear-gradient(
      45deg,
      var(--color-error-surface) 0 4px,
      var(--color-error) 4px 6px
    );
  }

  .cell.clearing {
    box-shadow: inset 0 0 0 3px var(--color-hint-border);
  }

  .cell.clearing:not(.filled, .ghost) {
    background: var(--color-hint);
  }
</style>
