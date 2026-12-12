<script lang="ts">
  import {
    COLOUR_DEFINITIONS,
    DIFFICULTY_IDS,
    DIFFICULTY_PRESETS,
    type DifficultyId,
  } from '@local/colour-game';
  import type { NewGameOptionsFormProps } from '../browser-game.js';
  import { COLOUR_DIFFICULTY_LABELS } from './colour-difficulty-labels.js';

  const { onSubmit }: NewGameOptionsFormProps = $props();

  let chosen = $state<DifficultyId>('normal');
  const preset = $derived(DIFFICULTY_PRESETS[chosen]);

  function handleSubmit(event: SubmitEvent): void {
    event.preventDefault();
    onSubmit({ difficulty: chosen });
  }
</script>

<form class="stack" onsubmit={handleSubmit}>
  <fieldset class="difficulty-choices">
    <legend>Difficulty</legend>
    {#each DIFFICULTY_IDS as difficulty (difficulty)}
      {@const choice = DIFFICULTY_PRESETS[difficulty]}
      <label class="choice">
        <input
          type="radio"
          name="difficulty"
          value={difficulty}
          checked={chosen === difficulty}
          onchange={() => {
            chosen = difficulty;
          }}
        />
        <span>{COLOUR_DIFFICULTY_LABELS[difficulty]}</span>
        <span class="muted">{choice.colours.length} colours</span>
      </label>
    {/each}
  </fieldset>

  <div>
    <p class="muted">Colours in this game</p>
    <ul class="preset-colours">
      {#each preset.colours as colourId (colourId)}
        {@const colour = COLOUR_DEFINITIONS[colourId]}
        <li>
          <span aria-hidden="true">{colour.symbol}</span>
          <span>{colour.name}</span>
        </li>
      {/each}
    </ul>
  </div>

  <button type="submit" class="button primary">Start game</button>
</form>

<style>
  .difficulty-choices {
    display: grid;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .choice {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .preset-colours {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin: 0.25rem 0 0;
    padding: 0;
    list-style: none;
  }

  .preset-colours li {
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }
</style>
