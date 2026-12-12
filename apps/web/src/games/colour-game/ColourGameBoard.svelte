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
  import type { PopEffect } from './pop-effect.js';

  interface Props {
    readonly cells: readonly (ColourId | null)[];
    readonly selectedGroup: readonly CellIndex[];
    readonly refusedIndex: CellIndex | null;
    readonly popEffects: readonly PopEffect[];
    readonly reducedMotion: boolean;
    readonly gameOver: boolean;
    readonly onSelect: (index: CellIndex) => void;
  }

  const {
    cells,
    selectedGroup,
    refusedIndex,
    popEffects,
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
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }
    // Keeping the native activation from also firing a click avoids selecting the tile twice.
    event.preventDefault();
    onSelect(index);
  }
</script>

<div class="board" role="grid" aria-label="Colour Game board" style:--board-size={BOARD_WIDTH}>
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
      <!-- Under reduced motion the popped cells keep a still highlight instead of a moving burst. -->
      <span
        class={`over-cell ${reducedMotion ? 'static-highlight' : 'burst'}`}
        data-reduced-motion={reducedMotion}
        style:--row={cell.row}
        style:--column={cell.column}
        aria-hidden="true"
      ></span>
    {/each}
    <span
      class="over-cell"
      style:--row={effect.pointsAt.row}
      style:--column={effect.pointsAt.column}
    >
      <PointsPopUp
        pointsEarned={effect.pointsEarned}
        cheerWords={effect.cheerWords}
        clearBonus={effect.clearBonus}
        textCellShare={0.5}
        riseCells={1.5}
      />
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

  .tile.empty {
    background: var(--color-background);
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
    box-shadow: inset 0 0 0 3px var(--color-accent);
  }

  .tile.rejected {
    animation: shake 0.35s ease-in-out;
    box-shadow: inset 0 0 0 3px var(--color-error);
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

  .tile.empty::after {
    content: none;
  }

  .tile:hover::after,
  .tile:focus-visible::after {
    opacity: 1;
  }

  .over-cell {
    /* The distance from one cell to the next: the board width plus the grid lines between
       cells, shared out between the columns. */
    --cell-pitch: calc((100cqi + var(--grid-line, 1px)) / var(--board-size));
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

  .static-highlight {
    width: var(--cell-pitch);
    aspect-ratio: 1;
    border: 3px solid var(--color-accent);
    border-radius: 8%;
    background: color-mix(in srgb, var(--color-accent) 25%, transparent);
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

  @keyframes shake {
    0%,
    100% {
      translate: 0;
    }

    25% {
      translate: -3px;
    }

    75% {
      translate: 3px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tile.rejected {
      animation: none;
    }

    .burst {
      display: none;
    }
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
