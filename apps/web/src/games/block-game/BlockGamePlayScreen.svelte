<script lang="ts">
  import {
    applyPlacement,
    columnOf,
    getShape,
    isGameOver,
    parseGameState,
    rowOf,
    shapeFitsAnywhere,
    type CellIndex,
    type GameState,
    type ShapeColour,
    type ShapeId,
  } from '@local/block-game';
  import { onDestroy } from 'svelte';
  import { getSoundPlayer } from '../../audio/sound-player.js';
  import GameOverPanel from '../../components/GameOverPanel.svelte';
  import StatusBar from '../../components/StatusBar.svelte';
  import type { BoardPosition } from '../board-position.js';
  import type { DetailField, PlayScreenProps } from '../browser-game.js';
  import { createReducedMotionPreference } from '../reduced-motion-preference.svelte.js';
  import {
    BLOCK_GAME_PRELOADED_SOUNDS,
    BLOCK_GAME_SOUNDS,
    lineClearSound,
  } from './block-game-sounds.js';
  import BlockGameBoard from './BlockGameBoard.svelte';
  import BlockGameShape from './BlockGameShape.svelte';
  import BlockGameSlots from './BlockGameSlots.svelte';
  import { BOARD_GRID_LINE_PX } from '../../components/board-grid-line.js';
  import { POP_UP_LONGEST_MS } from '../../components/pop-up-timing.js';
  import type { ClearEffect } from './clear-effect.js';
  import {
    chooseSlot,
    describeDestination,
    placementMoveFor,
    previewPlacementForCell,
    type SlotSelection,
  } from './block-game-selection.js';
  import {
    cellPitchOf,
    findDropTarget,
    grabOffsetFor,
    type BoardMetrics,
    type DropTarget,
    type ScreenPoint,
  } from './drop-target.js';
  import { buildPlacementPreview, type PlacementPreview } from './placement-preview.js';
  import { PLACEMENT_REFUSAL_MESSAGES } from './placement-refusal-messages.js';
  import { createTimedList, createTimedValue, FEEDBACK_SHOW_MS } from '../timed-state.svelte.js';

  const RETURNED_SLOT_SHOW_MS = 400;
  const CLEAR_EFFECT_SHOW_MS = POP_UP_LONGEST_MS;
  // A finger tap wobbles by a pixel or two; a drag starts only after a real move.
  const TOUCH_DRAG_SLOP_PX = 8;

  /** A shape on its way from a slot to the board. */
  interface ActiveDrag {
    readonly slotIndex: number;
    readonly shapeId: ShapeId;
    readonly pointerId: number;
    /** Where the pointer holds the shape, from the shape's top-left corner. */
    readonly grabOffset: ScreenPoint;
    /** The board cell pitch when the shape was picked up, so it is drawn at board size. */
    readonly cellPitchPx: number;
    readonly shapeTopLeft: ScreenPoint;
    /** Where the shape would land if dropped now, or null when it is not over the board. */
    readonly target: DropTarget | null;
    /** Where the pointer first went down, so a touch jitter is not mistaken for a drag. */
    readonly pointerStart: ScreenPoint;
  }

  const { storedState, saveMove, newGamePath, dashboardPath }: PlayScreenProps = $props();

  // The shared play page builds a new screen for every load, so only the first state is read.
  function readStoredState(): GameState {
    return parseGameState(storedState);
  }

  let gameState: GameState = $state.raw(readStoredState());
  // A press starts a drag only once the pointer moves, so a tap can still select the slot.
  let pendingDrag: ActiveDrag | null = null;
  // Tells the release whether the press moved, so a slot tap and a drag are answered once each.
  let pointerMoved = false;
  let drag: ActiveDrag | null = $state.raw(null);
  let selectedSlot = $state.raw<SlotSelection | null>(null);
  let focusedCell: BoardPosition | null = $state.raw(null);
  let focusBoardAfterSelection = $state(false);
  // Set by the capture handler when the slot was activated with Enter or Space.
  let keyboardSlotSelection = false;
  const returnedSlotIndex = createTimedValue<number>(RETURNED_SLOT_SHOW_MS);
  const feedback = createTimedValue<string>(FEEDBACK_SHOW_MS);
  const clearEffects = createTimedList<ClearEffect>(CLEAR_EFFECT_SHOW_MS);
  let boardElement: HTMLElement | undefined = $state();

  const soundPlayer = getSoundPlayer();
  soundPlayer.preload(BLOCK_GAME_PRELOADED_SOUNDS);
  const reducedMotion = createReducedMotionPreference();

  const gameOver = $derived(isGameOver(gameState));
  // Score and streak stay on screen during play (BG-16).
  const statusFields: readonly DetailField[] = $derived([
    { label: 'Score', value: String(gameState.score) },
    { label: 'Streak', value: String(gameState.streak) },
    { label: 'Lines', value: String(gameState.linesCleared) },
  ]);
  const slotFits = $derived(
    gameState.slots.map((shapeId) => shapeId !== null && shapeFitsAnywhere(gameState, shapeId)),
  );
  const selectedPreview: PlacementPreview | null = $derived(
    selectedSlot === null || focusedCell === null
      ? null
      : previewPlacementForCell(gameState, selectedSlot.shapeId, focusedCell),
  );
  const preview: PlacementPreview | null = $derived(
    drag === null ? selectedPreview : previewOf(drag),
  );
  const previewColour: ShapeColour | null = $derived.by(() => {
    if (drag !== null) {
      return getShape(drag.shapeId).colour;
    }
    if (selectedSlot !== null) {
      return getShape(selectedSlot.shapeId).colour;
    }
    return null;
  });

  onDestroy(() => {
    reducedMotion.dispose();
    returnedSlotIndex.dispose();
    feedback.dispose();
    clearEffects.dispose();
  });

  // Moves focus to the first destination cell so a keyboard player can choose it right away.
  $effect(() => {
    if (!focusBoardAfterSelection || selectedSlot === null || boardElement === undefined) {
      return;
    }
    const firstCellName = describeDestination({ row: 0, column: 0 });
    const firstCell = boardElement.querySelector(`button[aria-label="${firstCellName}"]`);
    if (!(firstCell instanceof HTMLElement)) {
      return;
    }
    focusBoardAfterSelection = false;
    firstCell.focus();
  });

  function previewOf(activeDrag: ActiveDrag | null): PlacementPreview | null {
    if (activeDrag?.target == null) {
      return null;
    }
    return buildPlacementPreview(gameState, activeDrag.shapeId, activeDrag.target);
  }

  function positionOf(index: CellIndex): BoardPosition {
    return { row: rowOf(index), column: columnOf(index) };
  }

  function middleOf(indexes: readonly CellIndex[]): BoardPosition {
    const positions = indexes.map(positionOf);
    const average = (values: readonly number[]): number =>
      Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
    return {
      row: average(positions.map((position) => position.row)),
      column: average(positions.map((position) => position.column)),
    };
  }

  /** Must be called before the placement is shown, while the cells still match. */
  function showClearEffect(
    clearedCellIndexes: readonly CellIndex[],
    placedCellIndexes: readonly CellIndex[],
    pointsEarned: number,
    cheerWords: string | null,
  ): void {
    clearEffects.add((id) => ({
      id,
      clearedCells: clearedCellIndexes.map(positionOf),
      pointsAt: middleOf(placedCellIndexes),
      pointsEarned,
      cheerWords,
    }));
  }

  /** Where the board cells are on the screen right now. Measured again on every move, since the
   *  page may have scrolled since the shape was picked up. */
  function measureBoard(): BoardMetrics {
    if (boardElement === undefined) {
      throw new Error('The board must be on screen before a shape can be dragged');
    }
    const rectangle = boardElement.getBoundingClientRect();
    return {
      left: rectangle.left + boardElement.clientLeft,
      top: rectangle.top + boardElement.clientTop,
      innerWidth: boardElement.clientWidth,
      gridLinePx: BOARD_GRID_LINE_PX,
    };
  }

  function isPastTouchSlop(activeDrag: ActiveDrag, pointer: ScreenPoint): boolean {
    return (
      Math.hypot(pointer.x - activeDrag.pointerStart.x, pointer.y - activeDrag.pointerStart.y) >
      TOUCH_DRAG_SLOP_PX
    );
  }

  function dragTo(activeDrag: ActiveDrag, pointer: ScreenPoint): ActiveDrag {
    const shapeTopLeft = {
      x: pointer.x - activeDrag.grabOffset.x,
      y: pointer.y - activeDrag.grabOffset.y,
    };
    const target = findDropTarget(measureBoard(), getShape(activeDrag.shapeId), shapeTopLeft);
    return { ...activeDrag, shapeTopLeft, target };
  }

  function pointerOf(event: PointerEvent): ScreenPoint {
    return { x: event.clientX, y: event.clientY };
  }

  function clearSelection(): void {
    selectedSlot = null;
    focusedCell = null;
    focusBoardAfterSelection = false;
  }

  function handlePickUp(slotIndex: number, event: PointerEvent): void {
    const shapeId = gameState.slots[slotIndex];
    if (shapeId === undefined) {
      throw new RangeError(`There is no slot ${String(slotIndex)}`);
    }
    if (shapeId === null) {
      return;
    }
    const cellPitchPx = cellPitchOf(measureBoard());
    const pickedUp: ActiveDrag = {
      slotIndex,
      shapeId,
      pointerId: event.pointerId,
      grabOffset: grabOffsetFor(getShape(shapeId), cellPitchPx, event.pointerType),
      cellPitchPx,
      shapeTopLeft: { x: 0, y: 0 },
      target: null,
      pointerStart: pointerOf(event),
    };
    pendingDrag = pickedUp;
    pointerMoved = false;
    soundPlayer.play(BLOCK_GAME_SOUNDS.pickUp);
  }

  function handlePointerMove(event: PointerEvent): void {
    const pointer = pointerOf(event);
    if (pendingDrag?.pointerId === event.pointerId || drag?.pointerId === event.pointerId) {
      pointerMoved = true;
    }
    if (drag === null && pendingDrag?.pointerId === event.pointerId) {
      if (event.pointerType === 'touch' && !isPastTouchSlop(pendingDrag, pointer)) {
        return;
      }
      const startedDrag = pendingDrag;
      pendingDrag = null;
      drag = dragTo(startedDrag, pointer);
      return;
    }
    if (drag?.pointerId !== event.pointerId) {
      return;
    }
    drag = dragTo(drag, pointer);
  }

  function handlePointerUp(event: PointerEvent): void {
    const pressedDrag = drag ?? pendingDrag;
    const moved = pointerMoved;
    pointerMoved = false;
    pendingDrag = null;
    if (pressedDrag?.pointerId !== event.pointerId) {
      return;
    }
    if (drag === null) {
      // A touch press that moved less than the drag slop is still a tap the slot cannot answer.
      if (moved) {
        handleSelectSlot(pressedDrag.slotIndex);
      }
      return;
    }
    const droppedDrag = dragTo(pressedDrag, pointerOf(event));
    drag = null;
    if (droppedDrag.target === null) {
      // Released away from the board, so the press selects the slot instead of placing (SYS-20).
      handleSelectSlot(droppedDrag.slotIndex);
      return;
    }
    const placed = placeShape(
      { slotIndex: droppedDrag.slotIndex, shapeId: droppedDrag.shapeId },
      { row: droppedDrag.target.topRow, column: droppedDrag.target.leftColumn },
    );
    if (placed) {
      clearSelection();
    }
  }

  /** A cancelled pointer, or the window losing focus, puts the shape back in its slot. */
  function cancelDrag(): void {
    pendingDrag = null;
    drag = null;
    pointerMoved = false;
  }

  function handlePointerCancel(event: PointerEvent): void {
    if (pendingDrag?.pointerId === event.pointerId) {
      pendingDrag = null;
      pointerMoved = false;
    }
    if (drag?.pointerId === event.pointerId) {
      cancelDrag();
    }
  }

  /**
   * Plays the game over sound alone when the placement ended the game, so two sounds never play on
   * top of each other. Returns the Chinese words of the line clear cheer, or null when none played.
   */
  function playPlacementSound(clearedLineCount: number, nextState: GameState): string | null {
    if (isGameOver(nextState)) {
      return soundPlayer.play(BLOCK_GAME_SOUNDS.gameOver);
    }
    return soundPlayer.play(
      clearedLineCount > 0
        ? lineClearSound(clearedLineCount, nextState.streak)
        : BLOCK_GAME_SOUNDS.place,
    );
  }

  /** Shows a placement right away, then sends it to the server to be saved (PS-07). */
  function placeShape(selection: SlotSelection, position: BoardPosition): boolean {
    const result = applyPlacement(gameState, selection.slotIndex, position.row, position.column);
    if (!result.accepted) {
      // The shape goes back to its slot (BG-06).
      returnedSlotIndex.show(selection.slotIndex);
      feedback.show(PLACEMENT_REFUSAL_MESSAGES[result.reason]);
      soundPlayer.play(BLOCK_GAME_SOUNDS.invalidDrop);
      return false;
    }
    const clearedLineCount = result.clearedRows.length + result.clearedColumns.length;
    const cheerWords = playPlacementSound(clearedLineCount, result.state);
    if (clearedLineCount > 0) {
      showClearEffect(
        result.clearedCellIndexes,
        result.placedCellIndexes,
        result.pointsEarned,
        cheerWords,
      );
    }
    gameState = result.state;
    saveMove(placementMoveFor(selection, position));
    return true;
  }

  function handleSelectSlot(slotIndex: number): void {
    if (gameOver) {
      return;
    }
    const viaKeyboard = keyboardSlotSelection;
    keyboardSlotSelection = false;
    const choice = chooseSlot(gameState.slots, selectedSlot, slotIndex);
    switch (choice.kind) {
      case 'selected':
        selectedSlot = choice.selection;
        focusedCell = viaKeyboard ? { row: 0, column: 0 } : null;
        focusBoardAfterSelection = viaKeyboard;
        return;
      case 'deselected':
        clearSelection();
        return;
      case 'refused':
        returnedSlotIndex.show(slotIndex);
        feedback.show(PLACEMENT_REFUSAL_MESSAGES[choice.reason]);
        soundPlayer.play(BLOCK_GAME_SOUNDS.invalidDrop);
        return;
    }
  }

  function handlePreviewCell(position: BoardPosition | null): void {
    if (selectedSlot === null) {
      return;
    }
    focusedCell = position;
  }

  function handleChooseCell(position: BoardPosition): void {
    if (selectedSlot === null) {
      return;
    }
    if (placeShape(selectedSlot, position)) {
      clearSelection();
    }
  }

  function handleScreenKeyDownCapture(event: KeyboardEvent): void {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }
    const target = event.target;
    if (target instanceof HTMLElement && target.closest('li.slot') !== null) {
      keyboardSlotSelection = true;
    }
  }
</script>

<svelte:window
  onpointermove={handlePointerMove}
  onpointerup={handlePointerUp}
  onpointercancel={handlePointerCancel}
  onblur={cancelDrag}
/>

<div class="play-screen" onkeydowncapture={handleScreenKeyDownCapture}>
  <StatusBar fields={statusFields} />
  <!-- Always takes up its line, so a message coming and going does not move the board mid-drag. -->
  <p class="feedback" class:shown={feedback.current !== null} role="status">
    {feedback.current ?? ''}
  </p>

  <BlockGameBoard
    cells={gameState.cells}
    {preview}
    {previewColour}
    clearEffects={clearEffects.items}
    selecting={selectedSlot !== null && drag === null}
    reducedMotion={reducedMotion.reduced}
    onPreviewCell={handlePreviewCell}
    onChooseCell={handleChooseCell}
    bind:boardElement
  />

  {#if gameOver}
    <!-- Shown when none of the shapes left in the hand fits on the board (BG-19, BG-20). -->
    <GameOverPanel
      reason="None of your remaining shapes fits on the board."
      finalResult={`Final score ${String(gameState.score)} with ${String(gameState.linesCleared)} lines cleared`}
      {newGamePath}
      {dashboardPath}
    />
  {:else}
    <BlockGameSlots
      slots={gameState.slots}
      {slotFits}
      draggedSlotIndex={drag?.slotIndex ?? null}
      returnedSlotIndex={returnedSlotIndex.current}
      selectedSlotIndex={selectedSlot?.slotIndex ?? null}
      disabled={gameOver}
      reducedMotion={reducedMotion.reduced}
      onSelect={handleSelectSlot}
      onPickUp={handlePickUp}
    />
  {/if}
</div>

{#if drag !== null}
  <!-- The shape follows the pointer at board size. It ignores the pointer, so it never gets in the
       way of the drop. -->
  <div
    class="dragged-shape"
    style:left={`${String(drag.shapeTopLeft.x)}px`}
    style:top={`${String(drag.shapeTopLeft.y)}px`}
  >
    <BlockGameShape
      shapeId={drag.shapeId}
      cellSize={`${String(drag.cellPitchPx - BOARD_GRID_LINE_PX)}px`}
      gap={`${String(BOARD_GRID_LINE_PX)}px`}
    />
  </div>
{/if}

<style>
  .play-screen {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .feedback {
    min-height: 2.25rem;
    margin: 0;
    padding: 0.5rem;
    border-radius: 6px;
    text-align: center;
  }

  .feedback.shown {
    background: var(--color-error-surface);
    color: var(--color-error);
  }

  .dragged-shape {
    position: fixed;
    z-index: 10;
    pointer-events: none;
    opacity: 0.9;
    filter: drop-shadow(0 6px 8px rgb(0 0 0 / 25%));
  }
</style>
