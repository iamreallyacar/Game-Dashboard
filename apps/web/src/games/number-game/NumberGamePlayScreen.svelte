<script lang="ts">
  import {
    applyAddNumbers,
    applyHint,
    applyReshuffle,
    BOARD_WIDTH,
    columnOf,
    DIFFICULTY_PRESETS,
    isGameOver,
    parseGameState,
    rowOf,
    type CellIndex,
    type CellPair,
    type GameState,
    type NumberGameMove,
  } from '@local/number-game';
  import { onDestroy } from 'svelte';
  import { getSoundPlayer, type Sound } from '../../audio/sound-player.js';
  import GameOverPanel from '../../components/GameOverPanel.svelte';
  import StatusBar from '../../components/StatusBar.svelte';
  import type { BoardPosition } from '../board-position.js';
  import { createReducedMotionPreference } from '../reduced-motion-preference.svelte.js';
  import type { DetailField, PlayScreenProps } from '../browser-game.js';
  import { DIFFICULTY_LABELS } from './difficulty-labels.js';
  import { POP_UP_LONGEST_MS } from '../../components/pop-up-timing.js';
  import type { MatchEffect } from './match-effect.js';
  import { MATCH_REFUSAL_MESSAGES } from './match-refusal-messages.js';
  import NumberGameActionBar from './NumberGameActionBar.svelte';
  import NumberGameBoard from './NumberGameBoard.svelte';
  import { NUMBER_GAME_PRELOADED_SOUNDS, NUMBER_GAME_SOUNDS } from './number-game-sounds.js';
  import { remainingActionSuggestion } from './remaining-action-suggestion.js';
  import { tapCell } from './tap-cell.js';
  import { createTimedList, createTimedValue, FEEDBACK_SHOW_MS } from '../timed-state.svelte.js';

  const REJECTED_PAIR_SHOW_MS = 400;
  const MATCH_EFFECT_SHOW_MS = POP_UP_LONGEST_MS;

  interface Feedback {
    readonly text: string;
    readonly tone: 'info' | 'error';
  }

  const { storedState, saveMove, newGamePath, dashboardPath }: PlayScreenProps = $props();

  // The shared play page builds a new screen for every load, so only the first state is read.
  function readStoredState(): GameState {
    return parseGameState(storedState);
  }

  let gameState: GameState = $state.raw(readStoredState());
  let selectedIndex: CellIndex | null = $state(null);
  let hintPair: CellPair | null = $state(null);
  const rejectedPair = createTimedValue<CellPair>(REJECTED_PAIR_SHOW_MS);
  const feedback = createTimedValue<Feedback>(FEEDBACK_SHOW_MS);
  const matchEffects = createTimedList<MatchEffect>(MATCH_EFFECT_SHOW_MS);

  const soundPlayer = getSoundPlayer();
  soundPlayer.preload(NUMBER_GAME_PRELOADED_SOUNDS);
  const reducedMotion = createReducedMotionPreference();

  const gameOver = $derived(isGameOver(gameState));
  // Score and stage stay on screen during play.
  const statusFields: readonly DetailField[] = $derived([
    { label: 'Score', value: String(gameState.score) },
    { label: 'Stage', value: String(gameState.stage) },
    { label: 'Difficulty', value: DIFFICULTY_LABELS[gameState.difficulty] },
  ]);
  const remainingActionMessage = $derived(remainingActionSuggestion(gameState));
  const stuckMessage: Feedback | null = $derived(
    remainingActionMessage === null ? null : { text: remainingActionMessage, tone: 'info' },
  );
  // The stuck warning stays until the player acts on it. Other messages show over it.
  const shownMessage = $derived(feedback.current ?? stuckMessage);
  const hintsAllowed = $derived(DIFFICULTY_PRESETS[gameState.difficulty].hintsPerStage !== 0);

  onDestroy(() => {
    reducedMotion.dispose();
    rejectedPair.dispose();
    feedback.dispose();
    matchEffects.dispose();
  });

  function showFeedback(text: string, tone: Feedback['tone']): void {
    feedback.show({ text, tone });
  }

  function positionOf(index: CellIndex): BoardPosition {
    return { row: rowOf(index, BOARD_WIDTH), column: columnOf(index, BOARD_WIDTH) };
  }

  /** Must be called before the match is shown, while the cells are still where they were tapped. */
  function showMatchEffect(
    firstIndex: CellIndex,
    secondIndex: CellIndex,
    nextScore: number,
    cheerWords: string | null,
  ): void {
    matchEffects.add((id) => ({
      id,
      firstCell: positionOf(firstIndex),
      secondCell: positionOf(secondIndex),
      pointsEarned: nextScore - gameState.score,
      cheerWords,
    }));
  }

  /**
   * Plays the sound of a move, or the game over sound alone when the move ended the game, so two
   * sounds never play on top of each other. Returns the Chinese words spoken in the sound, if any.
   */
  function playMoveSound(nextState: GameState, moveSound: Sound): string | null {
    return soundPlayer.play(isGameOver(nextState) ? NUMBER_GAME_SOUNDS.gameOver : moveSound);
  }

  /** Shows a move right away, then sends it to the server to be saved. */
  function playMove(nextState: GameState, move: NumberGameMove): void {
    gameState = nextState;
    selectedIndex = null;
    hintPair = null;
    if (isGameOver(nextState)) {
      saveMove(move, { endsGame: true });
    } else {
      saveMove(move);
    }
  }

  function handleTap(index: CellIndex): void {
    const outcome = tapCell(gameState, selectedIndex, index);
    switch (outcome.kind) {
      case 'ignored':
        return;
      case 'selected':
        selectedIndex = outcome.selectedIndex;
        soundPlayer.play(NUMBER_GAME_SOUNDS.select);
        return;
      case 'deselected':
        selectedIndex = null;
        return;
      case 'refused':
        selectedIndex = null;
        rejectedPair.show({ firstIndex: outcome.firstIndex, secondIndex: outcome.secondIndex });
        showFeedback(MATCH_REFUSAL_MESSAGES[outcome.reason], 'error');
        soundPlayer.play(NUMBER_GAME_SOUNDS.wrongMatch);
        return;
      case 'matched': {
        const clearedStage = gameState.stage;
        const cheerWords = playMoveSound(
          outcome.match.state,
          outcome.match.stageCleared
            ? NUMBER_GAME_SOUNDS.stageClear
            : NUMBER_GAME_SOUNDS.matchShout,
        );
        showMatchEffect(
          outcome.firstIndex,
          outcome.secondIndex,
          outcome.match.state.score,
          cheerWords,
        );
        playMove(outcome.match.state, {
          type: 'match',
          firstIndex: outcome.firstIndex,
          secondIndex: outcome.secondIndex,
        });
        if (outcome.match.stageCleared) {
          showFeedback(`Stage ${String(clearedStage)} cleared! On to the next board`, 'info');
        }
        return;
      }
    }
  }

  function handleAddNumbers(): void {
    const result = applyAddNumbers(gameState);
    if (result.accepted) {
      playMove(result.state, { type: 'add-numbers' });
      playMoveSound(result.state, NUMBER_GAME_SOUNDS.addNumbers);
    }
  }

  function handleReshuffle(): void {
    const result = applyReshuffle(gameState);
    if (!result.accepted) {
      return;
    }
    playMove(result.state, { type: 'reshuffle' });
    showFeedback('Reshuffle used. The numbers are rearranged.', 'info');
    playMoveSound(result.state, NUMBER_GAME_SOUNDS.reshuffle);
  }

  function handleHint(): void {
    const result = applyHint(gameState);
    if (!result.accepted) {
      return;
    }
    playMove(result.state, { type: 'hint' });
    hintPair = result.pair;
    playMoveSound(result.state, NUMBER_GAME_SOUNDS.hint);
  }
</script>

<div class="play-screen">
  <div class="sticky-top">
    <StatusBar fields={statusFields} />
    <!-- Always takes up its line, so a message coming and going does not move the board under a tap. -->
    <p
      class="feedback"
      class:shown={shownMessage !== null}
      class:error={shownMessage?.tone === 'error'}
      role="status"
    >
      {shownMessage?.text ?? ''}
    </p>
  </div>

  <NumberGameBoard
    cells={gameState.cells}
    width={BOARD_WIDTH}
    {selectedIndex}
    {hintPair}
    rejectedPair={rejectedPair.current}
    matchEffects={matchEffects.items}
    reducedMotion={reducedMotion.reduced}
    disabled={gameOver}
    onTap={handleTap}
  />

  {#if gameOver}
    <!-- Shown when no pair is left and Add Numbers is used up. -->
    <GameOverPanel
      reason="No pairs are left and Add Numbers and Reshuffle are both used up."
      finalResult={`Final score ${String(gameState.score)} on stage ${String(gameState.stage)}`}
      {newGamePath}
      {dashboardPath}
    />
  {:else}
    <div class="sticky-bottom">
      <NumberGameActionBar
        addNumbersLeft={gameState.addNumbersLeft}
        reshuffleLeft={gameState.reshuffleLeft}
        hintsLeft={gameState.hintsLeft}
        {hintsAllowed}
        hintShown={hintPair !== null}
        onAddNumbers={handleAddNumbers}
        onReshuffle={handleReshuffle}
        onHint={handleHint}
      />
    </div>
  {/if}
</div>

<style>
  .play-screen {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .sticky-top,
  .sticky-bottom {
    position: sticky;
    z-index: 1;
    padding: 0.5rem 0;
    background: var(--color-background);
  }

  .sticky-top {
    top: 0;
  }

  .sticky-bottom {
    bottom: 0;
  }

  .feedback {
    min-height: 2.25rem;
    margin: 0.5rem 0 0;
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
