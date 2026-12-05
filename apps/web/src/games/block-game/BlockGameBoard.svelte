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
  import type { BoardPosition } from '../board-position.js';
  import { BLOCK_COLOURS } from './block-colours.js';
  import { describeDestination } from './block-game-selection.js';
  import BlockGameClearEffect from './BlockGameClearEffect.svelte';
  import type { ClearEffect } from './clear-effect.js';
  import type { PlacementPreview } from './placement-preview.js';

  interface Props {
    readonly cells: readonly BoardCell[];
    /** Where the dragged or selected shape would land, or null when nothing is previewed (BG-07). */
    readonly preview: PlacementPreview | null;
    /** The colour of the dragged or selected shape, used for its preview. */
    readonly previewColour: ShapeColour | null;
    readonly clearEffects: readonly ClearEffect[];
    /** Whether a slot is selected, so the cells are destination buttons (SYS-20). */
    readonly selecting: boolean;
    /** Whether the device asks for reduced motion (SYS-24). */
    readonly reducedMotion: boolean;
    readonly onPreviewCell: (position: BoardPosition | null) => void;
    readonly onChooseCell: (position: BoardPosition) => void;
    /** The grid element, so the play screen can measure where the cells are on the screen. */
    boardElement?: HTMLElement | undefined;
  }

  let {
    cells,
    preview,
    previewColour,
    clearEffects,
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
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }
    // Keeps the browser from also turning the key press into a click.
    event.preventDefault();
    onChooseCell(position);
  }
</script>

<!-- A square board that is always fully on screen (BG-01, BG-02). The lines between cells are the
     board background showing through the gaps (BG-03). While a shape is selected, every cell is a
     destination button; otherwise the board is one labelled image for screen readers. -->
<div
  class="board"
  style:--board-size={BOARD_SIZE}
  style:--grid-line={`${String(BOARD_GRID_LINE_PX)}px`}
  bind:this={boardElement}
  role={selecting ? 'group' : 'img'}
  aria-label={boardName}
  data-selecting={selecting}
  data-reduced-motion={reducedMotion}
  data-preview-handler={onPreviewCell.name}
  data-choose-handler={onChooseCell.name}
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
</div>

<style>
  .board {
    position: relative;
    container-type: inline-size;
    display: grid;
    grid-template-columns: repeat(var(--board-size), minmax(0, 1fr));
    gap: var(--grid-line);
    /* Wide enough to play comfortably, but never wider than the screen, and short enough on a
       phone that the slots still fit below it. */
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

  button.cell:focus-visible {
    outline: 2px solid var(--color-text);
    outline-offset: -2px;
  }

  /* Filled cells are drawn raised, so they differ from empty cells by more than colour. */
  .cell.filled {
    border-radius: 3px;
    background: var(--block-colour);
    box-shadow:
      inset 0 -3px 0 rgb(0 0 0 / 22%),
      inset 0 2px 0 rgb(255 255 255 / 30%);
  }

  .cell.ghost {
    background: color-mix(in srgb, var(--ghost-colour) 45%, var(--color-surface));
    box-shadow: inset 0 0 0 2px var(--ghost-colour);
  }

  /* Stripes as well as the error colour, so a shape that does not fit is clear without colour. */
  .cell.blocked {
    background: repeating-linear-gradient(
      45deg,
      var(--color-error-surface) 0 4px,
      var(--color-error) 4px 6px
    );
  }

  /* A thick inner frame marks the cells of the lines that would clear. */
  .cell.clearing {
    box-shadow: inset 0 0 0 3px var(--color-hint-border);
  }

  .cell.clearing:not(.filled, .ghost) {
    background: var(--color-hint);
  }
</style>
