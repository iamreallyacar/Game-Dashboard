<script lang="ts">
  interface Props {
    readonly reason: string;
    readonly finalResult: string;
    readonly newGamePath: string;
    readonly dashboardPath: string;
    readonly newGameLabel?: string;
  }

  const {
    reason,
    finalResult,
    newGamePath,
    dashboardPath,
    newGameLabel = 'New Game',
  }: Props = $props();
</script>

<section class="panel game-over stack" aria-live="polite">
  <h2>Game over</h2>
  <p>{reason}</p>
  <p class="final-result">{finalResult}</p>
  <p class="muted">The result is added to the high scores.</p>
  <div class="button-row">
    <a class="button primary" href={newGamePath}>{newGameLabel}</a>
    <a class="button" href={dashboardPath}>Dashboard</a>
  </div>
</section>

<style>
  .game-over {
    border-top: 3px solid var(--color-accent);
  }

  h2,
  p {
    margin: 0;
  }

  .final-result {
    padding: 0.625rem 0.75rem;
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-md);
    background: var(--color-surface-subtle);
    color: var(--color-text);
    font-size: 1.2rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
</style>
