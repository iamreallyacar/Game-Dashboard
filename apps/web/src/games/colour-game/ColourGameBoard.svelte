<script lang="ts">
  import {
    BOARD_WIDTH,
    COLOUR_DEFINITIONS,
    columnOf,
    rowOf,
    type CellIndex,
    type ColourId,
  } from '@local/colour-game';
  import PointsPopUp from '../../components/PointsPopUp.svelte';
  import type { BoardCurseEffect } from '../board-position.js';
  import type { PopEffect } from './colour-game-selection.js';

  interface Props {
    readonly cells: readonly (ColourId | null)[];
    readonly selectedGroup: readonly CellIndex[];
    readonly refusedIndex: CellIndex | null;
    readonly popEffects: readonly PopEffect[];
    readonly curseEffects?: readonly BoardCurseEffect[];
    readonly reducedMotion: boolean;
    readonly gameOver: boolean;
    readonly onSelect: (index: CellIndex) => void;
  }

  const {
    cells,
    selectedGroup,
    refusedIndex,
    popEffects,
    curseEffects = [],
    reducedMotion,
    gameOver,
    onSelect,
  }: Props = $props();

  function describeCell(index: CellIndex): string {
    const row = String(rowOf(index, BOARD_WIDTH) + 1);
    const column = String(columnOf(index, BOARD_WIDTH) + 1);
    return `Empty, row ${row} column ${column}`;
  }

  function handleKeyDown(event: KeyboardEvent, index: CellIndex): void {
    if (event.repeat || (event.key !== 'Enter' && event.key !== ' ')) {
      return;
    }
    event.preventDefault();
    onSelect(index);
  }
</script>

<div
  class="board board-frame"
  role="group"
  aria-label="Colour Game board"
  style:--board-size={BOARD_WIDTH}
>
  {#each cells as colourId, index (index)}
    {@const colour = colourId === null ? null : COLOUR_DEFINITIONS[colourId]}
    {@const row = rowOf(index, BOARD_WIDTH) + 1}
    {@const column = columnOf(index, BOARD_WIDTH) + 1}
    {@const selected = selectedGroup.includes(index)}
    <button
      type="button"
      class={`tile${colour === null ? ' empty' : ` colour-${colour.id}`}`}
      class:selected
      class:rejected={refusedIndex === index}
      title={colour === null ? undefined : colour.name}
      data-colour-name={colour === null ? undefined : colour.name}
      aria-pressed={selected ? 'true' : 'false'}
      aria-label={colour === null
        ? describeCell(index)
        : `${colour.name} ${colour.symbolLabel}, row ${String(row)} column ${String(column)}`}
      disabled={gameOver}
      onclick={() => {
        onSelect(index);
      }}
      onkeydown={(event) => {
        handleKeyDown(event, index);
      }}
    >
      {#if colour !== null}
        <span aria-hidden="true">{colour.symbol}</span>
      {/if}
    </button>
  {/each}
  {#each popEffects as effect (effect.id)}
    {#each effect.poppedCells as cell (`${String(effect.id)}-${String(cell.row)}-${String(cell.column)}`)}
      <span
        class={`over-cell ${reducedMotion ? 'static-highlight' : 'burst'}`}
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
        clearBonus={effect.clearBonus}
        textCellShare={0.5}
        riseCells={1.5}
      />
    </span>
  {/each}
  {#each curseEffects as curse (curse.id)}
    <span
      class="over-cell pop-up-anchor"
      style:--row={curse.position.row}
      style:--column={curse.position.column}
    >
      <PointsPopUp curseWords={curse.words} textCellShare={0.5} riseCells={1.5} />
    </span>
  {/each}
</div>

<style>
  .board {
    position: relative;
    container-type: inline-size;
    display: grid;
    grid-template-columns: repeat(var(--board-size), minmax(0, 1fr));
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
    cursor: pointer;
  }

  .tile:not(.empty) {
    border-radius: 3px;
    box-shadow:
      inset 0 -3px 0 rgb(0 0 0 / 22%),
      inset 0 2px 0 rgb(255 255 255 / 28%);
    transition:
      filter var(--transition-fast),
      box-shadow var(--transition-fast);
  }

  .tile:nth-child(1) {
    border-top-left-radius: calc(var(--radius-md) - 2px);
  }

  .tile:nth-child(10) {
    border-top-right-radius: calc(var(--radius-md) - 2px);
  }

  .tile:nth-child(91) {
    border-bottom-left-radius: calc(var(--radius-md) - 2px);
  }

  .tile:nth-child(100) {
    border-bottom-right-radius: calc(var(--radius-md) - 2px);
  }

  @media (hover: hover) {
    .tile:not(.empty, :disabled):hover {
      filter: brightness(1.06);
    }
  }

  .tile.empty {
    background: var(--color-surface-recessed);
    cursor: default;
  }

  .tile:disabled {
    cursor: default;
  }

  .tile:focus-visible {
    outline: 2px solid var(--color-text);
    outline-offset: -3px;
  }

  .tile.selected {
    box-shadow:
      inset 0 0 0 3px var(--color-surface),
      inset 0 0 0 5px var(--color-text);
    filter: brightness(1.08);
  }

  .tile.rejected {
    animation: shake 0.35s ease-in-out;
    box-shadow:
      inset 0 0 0 3px var(--color-surface),
      inset 0 0 0 5px var(--color-error);
  }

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

  .tile.empty::after {
    content: none;
  }

  .tile:hover::after,
  .tile:focus-visible::after {
    opacity: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    .tile.rejected {
      animation: none;
    }
  }

  .colour-red {
    background: var(--color-tile-red);
  }

  .colour-blue {
    background: var(--color-tile-blue);
  }

  .colour-green {
    background: var(--color-tile-green);
  }

  .colour-yellow {
    background: var(--color-tile-yellow);
  }

  .colour-purple {
    background: var(--color-tile-purple);
  }
</style>
