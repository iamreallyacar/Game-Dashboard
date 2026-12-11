<script lang="ts">
  import type { HintAllowance } from '@local/number-game';

  interface Props {
    readonly addNumbersLeft: number;
    readonly reshuffleLeft: number;
    readonly hintsLeft: HintAllowance;
    /** False when the difficulty gives no hints at all, which hides the hint button. */
    readonly hintsAllowed: boolean;
    /** True while a hint is on screen, so a second press does not use up another hint. */
    readonly hintShown: boolean;
    readonly onAddNumbers: () => void;
    readonly onReshuffle: () => void;
    readonly onHint: () => void;
  }

  const {
    addNumbersLeft,
    reshuffleLeft,
    hintsLeft,
    hintsAllowed,
    hintShown,
    onAddNumbers,
    onReshuffle,
    onHint,
  }: Props = $props();

  const hintsLeftText = $derived(
    hintsLeft === 'unlimited' ? 'unlimited' : `${String(hintsLeft)} left`,
  );
</script>

<!-- Each action keeps its own note, so the reset rules read next to the control they belong to. -->
<div class="action-bar">
  <div class="action">
    <button
      type="button"
      class="button primary"
      disabled={addNumbersLeft <= 0}
      onclick={onAddNumbers}
    >
      Add Numbers ({addNumbersLeft} left)
    </button>
    <span class="note">(resets each stage)</span>
  </div>
  <div class="action">
    <button type="button" class="button" disabled={reshuffleLeft <= 0} onclick={onReshuffle}>
      Reshuffle ({reshuffleLeft} left)
    </button>
    <span class="note">(once per round)</span>
  </div>
  {#if hintsAllowed}
    <div class="action">
      <button type="button" class="button" disabled={hintShown || hintsLeft === 0} onclick={onHint}>
        Hint ({hintsLeftText})
      </button>
      <span class="note">(resets each stage)</span>
    </div>
  {/if}
</div>

<style>
  .action-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .action {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.25rem;
    min-width: 8rem;
  }

  .action :global(.button) {
    width: 100%;
  }

  .note {
    font-size: 0.8rem;
    text-align: center;
  }
</style>
