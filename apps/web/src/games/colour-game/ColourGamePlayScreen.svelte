<script lang="ts">
  import {
    applyPop,
    BOARD_WIDTH,
    clearBonus,
    columnOf,
    DIFFICULTY_PRESETS,
    isGameOver,
    parseGameState,
    rowOf,
    type CellIndex,
    type GameState,
  } from '@local/colour-game';
  import { onDestroy } from 'svelte';
  import { getSoundPlayer, type Sound } from '../../audio/sound-player.js';
  import GameOverPanel from '../../components/GameOverPanel.svelte';
  import { POP_UP_LONGEST_MS } from '../../components/pop-up-timing.js';
  import StatusBar from '../../components/StatusBar.svelte';
  import type { BoardPosition } from '../board-position.js';
  import type { DetailField, PlayScreenProps } from '../browser-game.js';
  import { createReducedMotionPreference } from '../reduced-motion-preference.svelte.js';
  import { createTimedList, createTimedValue, FEEDBACK_SHOW_MS } from '../timed-state.svelte.js';
  import { COLOUR_DIFFICULTY_LABELS } from './colour-difficulty-labels.js';
  import ColourGameBoard from './ColourGameBoard.svelte';
  import ColourGameLegend from './ColourGameLegend.svelte';
  import { selectTile } from './colour-game-selection.js';
  import { COLOUR_GAME_PRELOADED_SOUNDS, COLOUR_GAME_SOUNDS } from './colour-game-sounds.js';
  import type { PopEffect } from './pop-effect.js';

  const REFUSED_TILE_SHOW_MS = 400;
  const BIG_POP_MIN_TILES = 5;
  // About three board rows: enough to show the final pop while the result panel stays readable.
  const GAME_OVER_BOARD_REVEAL_PX = 120;

  const { storedState, saveMove, newGamePath, dashboardPath }: PlayScreenProps = $props();

  // The shared play page builds a new screen for every load, so the saved state is read once.
  function readStoredState(): GameState {
    return parseGameState(storedState);
  }

  let gameState: GameState = $state.raw(readStoredState());
  let selectedGroup: readonly CellIndex[] = $state.raw([]);
  let previewPoints: number | null = $state(null);
  const refusedIndex = createTimedValue<CellIndex>(REFUSED_TILE_SHOW_MS);
  const feedback = createTimedValue<string>(FEEDBACK_SHOW_MS);
  const popEffects = createTimedList<PopEffect>(POP_UP_LONGEST_MS);

  let boardArea: HTMLElement | undefined = $state();
  const soundPlayer = getSoundPlayer();
  soundPlayer.preload(COLOUR_GAME_PRELOADED_SOUNDS);
  const reducedMotion = createReducedMotionPreference();

  const gameOver = $derived(isGameOver(gameState));
  // Score, tiles left, and difficulty stay on screen during play.
  const statusFields: readonly DetailField[] = $derived([
    { label: 'Score', value: String(gameState.score) },
    { label: 'Tiles left', value: String(gameState.tilesLeft) },
    { label: 'Difficulty', value: COLOUR_DIFFICULTY_LABELS[gameState.difficulty] },
  ]);
  const coloursInPlay = $derived(DIFFICULTY_PRESETS[gameState.difficulty].colours);
  const previewText = $derived(
    selectedGroup.length < 2 || previewPoints === null
      ? null
      : `${String(selectedGroup.length)} tiles worth ${String(previewPoints)} points`,
  );
  const shownMessage = $derived(previewText ?? feedback.current);
  const finalResult = $derived.by(() => {
    const score = String(gameState.score);
    const tilesLeft = gameState.tilesLeft;
    if (!gameOver) {
      return `Final score ${score}`;
    }
    if (tilesLeft === 0) {
      return `Final score ${score} with the board cleared and a clear bonus of ${String(
        clearBonus(tilesLeft),
      )}`;
    }
    const bonus = clearBonus(tilesLeft);
    return bonus > 0
      ? `Final score ${score} with ${String(tilesLeft)} tiles left and a clear bonus of ${String(bonus)}`
      : `Final score ${score} with ${String(tilesLeft)} tiles left`;
  });

  onDestroy(() => {
    reducedMotion.dispose();
    refusedIndex.dispose();
    feedback.dispose();
    popEffects.dispose();
  });

  // The result panel pushes the board below a phone screen, so scroll just enough to keep the
  // final pop, its clear bonus, and its cheer words in view beside the result.
  $effect(() => {
    if (!gameOver || boardArea === undefined) {
      return;
    }
    const boardBounds = boardArea.getBoundingClientRect();
    if (boardBounds.height === 0) {
      return;
    }
    const reveal = Math.min(boardBounds.height, GAME_OVER_BOARD_REVEAL_PX);
    const hiddenBelow = boardBounds.top + reveal - window.innerHeight;
    if (hiddenBelow > 0) {
      window.scrollBy(0, hiddenBelow);
    }
  });

  function positionOf(index: CellIndex): BoardPosition {
    return { row: rowOf(index, BOARD_WIDTH), column: columnOf(index, BOARD_WIDTH) };
  }

  /** The cell above the group's top centre, so the points float up from above the group. */
  function pointsAboveGroup(indexes: readonly CellIndex[]): BoardPosition {
    const positions = indexes.map(positionOf);
    const topRow = Math.min(...positions.map((position) => position.row));
    const average = (values: readonly number[]): number =>
      Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
    return {
      row: Math.max(0, topRow - 1),
      column: average(positions.map((position) => position.column)),
    };
  }

  function showPopEffect(
    poppedIndexes: readonly CellIndex[],
    pointsEarned: number,
    clearBonusPoints: number,
    cheerWords: string | null,
  ): void {
    popEffects.add((id) => ({
      id,
      poppedCells: poppedIndexes.map(positionOf),
      pointsAt: pointsAboveGroup(poppedIndexes),
      pointsEarned,
      clearBonus: clearBonusPoints,
      cheerWords,
    }));
  }

  function choosePopSound(
    poppedTileCount: number,
    clearBonusPoints: number,
    endsGame: boolean,
  ): Sound {
    if (endsGame) {
      // A cleared board celebrates over bells, while an ordinary ending gets the shared groan alone.
      return clearBonusPoints > 0 ? COLOUR_GAME_SOUNDS.clearBonusPop : COLOUR_GAME_SOUNDS.gameOver;
    }
    return poppedTileCount >= BIG_POP_MIN_TILES
      ? COLOUR_GAME_SOUNDS.bigPop
      : COLOUR_GAME_SOUNDS.pop;
  }

  function clearSelection(): void {
    selectedGroup = [];
    previewPoints = null;
  }

  function handleSelect(index: CellIndex): void {
    if (gameOver) {
      return;
    }
    const outcome = selectTile(gameState, selectedGroup, index);
    switch (outcome.kind) {
      case 'cleared':
        clearSelection();
        return;
      case 'highlighted':
        selectedGroup = outcome.group.indexes;
        previewPoints = outcome.points;
        soundPlayer.play(COLOUR_GAME_SOUNDS.select);
        return;
      case 'refused':
        clearSelection();
        refusedIndex.show(outcome.index);
        feedback.show('That tile is not part of a group of two or more.');
        soundPlayer.play(COLOUR_GAME_SOUNDS.wrongMatch);
        return;
      case 'popped': {
        const result = applyPop(gameState, outcome.move.index);
        if (!result.accepted) {
          // selectTile and applyPop share the same group rule, so this cannot happen.
          throw new Error(`The selection was accepted but the pop was refused: ${result.reason}`);
        }
        const popSound = choosePopSound(
          result.poppedIndexes.length,
          result.clearBonus,
          result.gameOver,
        );
        // The player returns the chosen cheer's words, or null when muted or no cheer plays.
        const cheerWords = soundPlayer.play(popSound);
        showPopEffect(result.poppedIndexes, result.pointsEarned, result.clearBonus, cheerWords);
        gameState = result.state;
        clearSelection();
        if (result.gameOver) {
          saveMove(outcome.move, { endsGame: true });
        } else {
          saveMove(outcome.move);
        }
        return;
      }
    }
  }
</script>

<div class="colour-play stack">
  <StatusBar fields={statusFields} />
  <!-- Always takes up its line, so a message coming and going does not move the board mid-selection. -->
  <p
    class="feedback"
    class:shown={shownMessage !== null}
    class:error={previewText === null && feedback.current !== null}
    role="status"
  >
    {shownMessage ?? ''}
  </p>

  {#if gameOver}
    <!-- Shown above the board when no two matching colours touch on a side, so the result fits on
         a phone without scrolling. -->
    <GameOverPanel
      reason="No two matching colours touch on a side."
      {finalResult}
      {newGamePath}
      {dashboardPath}
    />
  {/if}

  <section class="stack">
    <h2>Colours in play</h2>
    <ColourGameLegend colours={coloursInPlay} />
  </section>

  <div bind:this={boardArea}>
    <ColourGameBoard
      cells={gameState.cells}
      {selectedGroup}
      refusedIndex={refusedIndex.current}
      popEffects={popEffects.items}
      reducedMotion={reducedMotion.reduced}
      {gameOver}
      onSelect={handleSelect}
    />
  </div>
</div>

<style>
  .colour-play {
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
    background: var(--color-hint);
  }

  .feedback.shown.error {
    background: var(--color-error-surface);
    color: var(--color-error);
  }
</style>
