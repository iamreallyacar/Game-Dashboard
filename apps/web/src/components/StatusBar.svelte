<script lang="ts">
  import type { DetailField } from '../games/browser-game.js';

  interface Props {
    readonly fields: readonly DetailField[];
  }

  const { fields }: Props = $props();
</script>

<dl class="status-bar" style:--field-count={fields.length}>
  {#each fields as field (field.label)}
    <div class="metric">
      <dt>{field.label}</dt>
      <dd>{field.value}</dd>
    </div>
  {/each}
</dl>

<style>
  .status-bar {
    display: grid;
    grid-template-columns: repeat(var(--field-count), minmax(0, 1fr));
    gap: 0.5rem;
    margin: 0;
    text-align: center;
  }

  .metric {
    min-width: 0;
    padding: 0.45rem 0.5rem;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    box-shadow: var(--shadow-xs);
  }

  dt {
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    line-height: 1.2;
    text-transform: uppercase;
    color: var(--color-muted);
  }

  dd {
    margin: 0.15rem 0 0;
    font-size: clamp(1.05rem, 3.8vw, 1.35rem);
    font-weight: 700;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    color: var(--color-text);
    overflow-wrap: anywhere;
  }
</style>
