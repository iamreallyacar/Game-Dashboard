<script lang="ts">
  import {
    applyPop,
    DIFFICULTY_PRESETS,
    parseGameState,
    type CellIndex,
    type GameState,
  } from '@local/colour-game';
  import { onDestroy } from 'svelte';
  import { getSoundPlayer } from '../../audio/sound-player.js';
  import StatusBar from '../../components/StatusBar.svelte';
  import type { DetailField, PlayScreenProps } from '../browser-game.js';
  import { createTimedValue, FEEDBACK_SHOW_MS } from '../timed-state.svelte.js';
  import { COLOUR_DIFFICULTY_LABELS } from './colour-difficulty-labels.js';
  import ColourGameBoard from './ColourGameBoard.svelte';
  import ColourGameLegend from './ColourGameLegend.svelte';
  import { selectTile } from './colour-game-selection.js';
  import { COLOUR_GAME_PRELOADED_SOUNDS, COLOUR_GAME_SOUNDS } from './colour-game-sounds.js';

  const REFUSED_TILE_SHOW_MS = 400;

  const { storedState, saveMove }: PlayScreenProps = $props();

  // The shared play page builds a new screen for every load, so the saved state is read once.
  function readStoredState(): GameState {
    return parseGameState(storedState);
  }

  let gameState: GameState = $state.raw(readStoredState());
  let selectedGroup: readonly CellIndex[] = $state.raw([]);
  let previewPoints: number | null = $state(null);
  const refusedIndex = createTimedValue<CellIndex>(REFUSED_TILE_SHOW_MS);
  const feedback = createTimedValue<string>(FEEDBACK_SHOW_MS);

  const soundPlayer = getSoundPlayer();
  soundPlayer.preload(COLOUR_GAME_PRELOADED_SOUNDS);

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

  onDestroy(() => {
    refusedIndex.dispose();
    feedback.dispose();
  });

  function clearSelection(): void {
    selectedGroup = [];
    previewPoints = null;
  }

  function handleSelect(index: CellIndex): void {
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
        gameState = result.state;
        clearSelection();
        soundPlayer.play(COLOUR_GAME_SOUNDS.pop);
        saveMove(outcome.move);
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

  <section class="stack">
    <h2>Colours in play</h2>
    <ColourGameLegend colours={coloursInPlay} />
  </section>

  <ColourGameBoard
    cells={gameState.cells}
    {selectedGroup}
    refusedIndex={refusedIndex.current}
    onSelect={handleSelect}
  />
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