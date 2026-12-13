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

<section class="panel stack" aria-live="polite">
  <h2>Game over</h2>
  <p>{reason}</p>
  <p class="final-result">{finalResult}</p>
  <p>The result is added to the high scores.</p>
  <div class="button-row">
    <a class="button primary" href={newGamePath}>{newGameLabel}</a>
    <a class="button" href={dashboardPath}>Dashboard</a>
  </div>
</section>

<style>
  h2,
  p {
    margin: 0;
  }

  .final-result {
    font-size: 1.25rem;
    font-weight: 700;
  }
</style>
