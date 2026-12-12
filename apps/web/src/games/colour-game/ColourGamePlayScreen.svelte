<script lang="ts">
  import { DIFFICULTY_PRESETS, parseGameState, type GameState } from '@local/colour-game';
  import StatusBar from '../../components/StatusBar.svelte';
  import type { DetailField, PlayScreenProps } from '../browser-game.js';
  import { COLOUR_DIFFICULTY_LABELS } from './colour-difficulty-labels.js';
  import ColourGameBoard from './ColourGameBoard.svelte';
  import ColourGameLegend from './ColourGameLegend.svelte';

  const { storedState }: PlayScreenProps = $props();

  // The shared play page builds a new screen for every load, so the saved state is read once.
  function readStoredState(): GameState {
    return parseGameState(storedState);
  }

  const gameState = readStoredState();

  const statusFields: readonly DetailField[] = [
    { label: 'Score', value: String(gameState.score) },
    { label: 'Tiles left', value: String(gameState.tilesLeft) },
    { label: 'Difficulty', value: COLOUR_DIFFICULTY_LABELS[gameState.difficulty] },
  ];
  const coloursInPlay = DIFFICULTY_PRESETS[gameState.difficulty].colours;
</script>

<div class="colour-play stack">
  <StatusBar fields={statusFields} />

  <section class="stack">
    <h2>Colours in play</h2>
    <ColourGameLegend colours={coloursInPlay} />
  </section>

  <ColourGameBoard cells={gameState.cells} />
</div>
