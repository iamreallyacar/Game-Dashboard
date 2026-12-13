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
  import type { BoardCurseEffect, BoardPosition } from '../board-position.js';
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
  import {
    PLACEMENT_REFUSAL_MESSAGES,
    type ClearEffect,
    type SlotCurseEffect,
  } from './block-game-ui.js';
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
    isPastTapWobble,
    type BoardMetrics,
    type DropTarget,
    type ScreenPoint,
  } from './drop-target.js';
  import { buildPlacementPreview, type PlacementPreview } from './placement-preview.js';
  import { createTimedList, createTimedValue, FEEDBACK_SHOW_MS } from '../timed-state.svelte.js';

  const RETURNED_SLOT_SHOW_MS = 400;
  const CLEAR_EFFECT_SHOW_MS = POP_UP_LONGEST_MS;

  interface ActiveDrag {
    readonly slotIndex: number;
    readonly shapeId: ShapeId;
    readonly pointerId: number;
    readonly grabOffset: ScreenPoint;
    readonly cellPitchPx: number;
    readonly shapeTopLeft: ScreenPoint;
    readonly target: DropTarget | null;
    readonly pointerStart: ScreenPoint;
  }

  const { storedState, saveMove, newGamePath, dashboardPath }: PlayScreenProps = $props();

  function readStoredState(): GameState {
    return parseGameState(storedState);
  }

  let gameState: GameState = $state.raw(readStoredState());
  let pendingDrag: ActiveDrag | null = null;
  let drag: ActiveDrag | null = $state.raw(null);
  let selectedSlot = $state.raw<SlotSelection | null>(null);
  let focusedCell: BoardPosition | null = $state.raw(null);
  let focusBoardAfterSelection = $state(false);
  let keyboardSlotSelection = false;
  const returnedSlotIndex = createTimedValue<number>(RETURNED_SLOT_SHOW_MS);
  const feedback = createTimedValue<string>(FEEDBACK_SHOW_MS);
  const clearEffects = createTimedList<ClearEffect>(CLEAR_EFFECT_SHOW_MS);
  const curseEffects = createTimedList<BoardCurseEffect>(CLEAR_EFFECT_SHOW_MS);
  const slotCurses = createTimedList<SlotCurseEffect>(CLEAR_EFFECT_SHOW_MS);
  let boardElement: HTMLElement | undefined = $state();

  const soundPlayer = getSoundPlayer();
  soundPlayer.preload(BLOCK_GAME_PRELOADED_SOUNDS);
  const reducedMotion = createReducedMotionPreference();

  const gameOver = $derived(isGameOver(gameState));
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
    curseEffects.dispose();
    slotCurses.dispose();
  });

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

  function showClearEffect(
    clearedCellIndexes: readonly CellIndex[],
    placedCellIndexes: readonly CellIndex[],
    pointsEarned: number,
    cheerWords: string | null,
    curseWords: string | null = null,
  ): void {
    clearEffects.add((id) => ({
      id,
      clearedCells: clearedCellIndexes.map(positionOf),
      pointsAt: middleOf(placedCellIndexes),
      pointsEarned,
      cheerWords,
      curseWords,
    }));
  }

  function showBoardCurse(position: BoardPosition, words: string | null): void {
    if (words === null) {
      return;
    }
    curseEffects.add((id) => ({ id, position, words }));
  }

  function showSlotCurse(slotIndex: number, words: string | null): void {
    if (words === null) {
      return;
    }
    slotCurses.add((id) => ({ id, slotIndex, words }));
  }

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
    soundPlayer.play(BLOCK_GAME_SOUNDS.pickUp);
  }

  function handlePointerMove(event: PointerEvent): void {
    const pointer = pointerOf(event);
    if (drag === null && pendingDrag?.pointerId === event.pointerId) {
      if (!isPastTapWobble(pendingDrag.pointerStart, pointer)) {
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
    if (pressedDrag?.pointerId !== event.pointerId) {
      return;
    }
    pendingDrag = null;
    if (drag === null) {
      return;
    }
    const droppedDrag = dragTo(pressedDrag, pointerOf(event));
    drag = null;
    if (droppedDrag.target === null) {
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

  function cancelDrag(): void {
    pendingDrag = null;
    drag = null;
  }

  function handlePointerCancel(event: PointerEvent): void {
    if (pendingDrag?.pointerId === event.pointerId) {
      pendingDrag = null;
    }
    if (drag?.pointerId === event.pointerId) {
      cancelDrag();
    }
  }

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

  function placeShape(selection: SlotSelection, position: BoardPosition): boolean {
    const result = applyPlacement(gameState, selection.slotIndex, position.row, position.column);
    if (!result.accepted) {
      returnedSlotIndex.show(selection.slotIndex);
      feedback.show(PLACEMENT_REFUSAL_MESSAGES[result.reason]);
      const curseWords = soundPlayer.play(BLOCK_GAME_SOUNDS.invalidDrop);
      showBoardCurse(position, curseWords);
      return false;
    }
    const clearedLineCount = result.clearedRows.length + result.clearedColumns.length;
    const endsGame = isGameOver(result.state);
    const words = playPlacementSound(clearedLineCount, result.state);
    if (clearedLineCount > 0) {
      showClearEffect(
        result.clearedCellIndexes,
        result.placedCellIndexes,
        result.pointsEarned,
        endsGame ? null : words,
        endsGame ? words : null,
      );
    } else if (endsGame) {
      showBoardCurse(middleOf(result.placedCellIndexes), words);
    }
    gameState = result.state;
    const move = placementMoveFor(selection, position);
    if (endsGame) {
      saveMove(move, { endsGame: true });
    } else {
      saveMove(move);
    }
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
      case 'refused': {
        returnedSlotIndex.show(slotIndex);
        feedback.show(PLACEMENT_REFUSAL_MESSAGES[choice.reason]);
        const curseWords = soundPlayer.play(BLOCK_GAME_SOUNDS.invalidDrop);
        showSlotCurse(slotIndex, curseWords);
        return;
      }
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
  <p class="feedback" class:shown={feedback.current !== null} role="status">
    {feedback.current ?? ''}
  </p>

  <BlockGameBoard
    cells={gameState.cells}
    {preview}
    {previewColour}
    clearEffects={clearEffects.items}
    curseEffects={curseEffects.items}
    selecting={selectedSlot !== null && drag === null}
    reducedMotion={reducedMotion.reduced}
    onPreviewCell={handlePreviewCell}
    onChooseCell={handleChooseCell}
    bind:boardElement
  />

  {#if gameOver}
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
      slotCurses={slotCurses.items}
      disabled={gameOver}
      reducedMotion={reducedMotion.reduced}
      onSelect={handleSelectSlot}
      onPickUp={handlePickUp}
    />
  {/if}
</div>

{#if drag !== null}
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
