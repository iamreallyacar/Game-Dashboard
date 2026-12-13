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
  import type { BoardCurseEffect, BoardPosition } from '../board-position.js';
  import type { DetailField, PlayScreenProps } from '../browser-game.js';
  import { createReducedMotionPreference } from '../reduced-motion-preference.svelte.js';
  import { createTimedList, createTimedValue, FEEDBACK_SHOW_MS } from '../timed-state.svelte.js';
  import { DIFFICULTY_LABELS } from '../difficulty-labels.js';
  import ColourGameBoard from './ColourGameBoard.svelte';
  import ColourGameLegend from './ColourGameLegend.svelte';
  import { selectTile, type PopEffect } from './colour-game-selection.js';
  import { COLOUR_GAME_PRELOADED_SOUNDS, COLOUR_GAME_SOUNDS } from './colour-game-sounds.js';

  const REFUSED_TILE_SHOW_MS = 400;
  const BIG_POP_MIN_TILES = 3;

  const { storedState, saveMove, newGamePath, dashboardPath }: PlayScreenProps = $props();

  function readStoredState(): GameState {
    return parseGameState(storedState);
  }

  let gameState: GameState = $state.raw(readStoredState());
  let selectedGroup: readonly CellIndex[] = $state.raw([]);
  let previewPoints: number | null = $state(null);
  const refusedIndex = createTimedValue<CellIndex>(REFUSED_TILE_SHOW_MS);
  const feedback = createTimedValue<string>(FEEDBACK_SHOW_MS);
  const popEffects = createTimedList<PopEffect>(POP_UP_LONGEST_MS);
  const curseEffects = createTimedList<BoardCurseEffect>(POP_UP_LONGEST_MS);

  const soundPlayer = getSoundPlayer();
  soundPlayer.preload(COLOUR_GAME_PRELOADED_SOUNDS);
  const reducedMotion = createReducedMotionPreference();

  const gameOver = $derived(isGameOver(gameState));
  const statusFields: readonly DetailField[] = $derived([
    { label: 'Score', value: String(gameState.score) },
    { label: 'Tiles left', value: String(gameState.tilesLeft) },
    { label: 'Difficulty', value: DIFFICULTY_LABELS[gameState.difficulty] },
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
    curseEffects.dispose();
  });

  function positionOf(index: CellIndex): BoardPosition {
    return { row: rowOf(index, BOARD_WIDTH), column: columnOf(index, BOARD_WIDTH) };
  }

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
    curseWords: string | null = null,
  ): void {
    popEffects.add((id) => ({
      id,
      poppedCells: poppedIndexes.map(positionOf),
      pointsAt: pointsAboveGroup(poppedIndexes),
      pointsEarned,
      clearBonus: clearBonusPoints,
      cheerWords,
      curseWords,
    }));
  }

  function showCurseEffect(position: BoardPosition, words: string | null): void {
    if (words === null) {
      return;
    }
    curseEffects.add((id) => ({ id, position, words }));
  }

  function choosePopSound(
    poppedTileCount: number,
    clearBonusPoints: number,
    endsGame: boolean,
  ): Sound {
    if (endsGame) {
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
      case 'refused': {
        clearSelection();
        refusedIndex.show(outcome.index);
        feedback.show('That tile is not part of a group of two or more.');
        const curseWords = soundPlayer.play(COLOUR_GAME_SOUNDS.wrongMatch);
        showCurseEffect(positionOf(outcome.index), curseWords);
        return;
      }
      case 'popped': {
        const result = applyPop(gameState, outcome.move.index);
        if (!result.accepted) {
          throw new Error(`The selection was accepted but the pop was refused: ${result.reason}`);
        }
        const popSound = choosePopSound(
          result.poppedIndexes.length,
          result.clearBonus,
          result.gameOver,
        );
        const words = soundPlayer.play(popSound);
        const isCurse = result.gameOver && result.clearBonus === 0;
        showPopEffect(
          result.poppedIndexes,
          result.pointsEarned,
          result.clearBonus,
          isCurse ? null : words,
          isCurse ? words : null,
        );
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
  <p
    class="feedback"
    class:shown={shownMessage !== null}
    class:error={previewText === null && feedback.current !== null}
    role="status"
  >
    {shownMessage ?? ''}
  </p>

  {#if gameOver}
    <GameOverPanel
      reason={gameState.tilesLeft === 0
        ? 'You cleared the whole board.'
        : 'No two matching colours touch on a side.'}
      {finalResult}
      {newGamePath}
      {dashboardPath}
    />
  {:else}
    <section class="stack">
      <h2>Colours in play</h2>
      <ColourGameLegend colours={coloursInPlay} />
    </section>
  {/if}

  <ColourGameBoard
    cells={gameState.cells}
    {selectedGroup}
    refusedIndex={refusedIndex.current}
    popEffects={popEffects.items}
    curseEffects={curseEffects.items}
    reducedMotion={reducedMotion.reduced}
    {gameOver}
    onSelect={handleSelect}
  />

  {#if gameOver}
    <section class="stack">
      <h2>Colours in play</h2>
      <ColourGameLegend colours={coloursInPlay} />
    </section>
  {/if}
</div>

<style>
  .colour-play {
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
