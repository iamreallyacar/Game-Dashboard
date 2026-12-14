<script lang="ts">
  import type { HintAllowance } from '@local/number-game';

  interface Props {
    readonly addNumbersLeft: number;
    readonly reshuffleLeft: number;
    readonly hintsLeft: HintAllowance;
    readonly hintsAllowed: boolean;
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
    font-size: 0.78rem;
    line-height: 1.25;
    color: var(--color-muted);
    text-align: center;
  }
</style>
