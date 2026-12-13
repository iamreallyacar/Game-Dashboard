<script lang="ts">
  import { POP_UP_LONGEST_MS } from './pop-up-timing.js';

  interface Props {
    readonly pointsEarned?: number | null;
    readonly cheerWords?: string | null;
    readonly curseWords?: string | null;
    readonly clearBonus?: number;
    readonly textCellShare: number;
    readonly riseCells: number;
  }

  const {
    pointsEarned = null,
    cheerWords = null,
    curseWords = null,
    clearBonus = 0,
    textCellShare,
    riseCells,
  }: Props = $props();
</script>

<span
  class="pop-up"
  style:--text-cell-share={textCellShare}
  style:--rise-cells={riseCells}
  style:--cheer-duration="{String(POP_UP_LONGEST_MS)}ms"
  aria-hidden="true"
>
  {#if pointsEarned !== null}
    <span class="points">+{pointsEarned}</span>
  {/if}
  {#if clearBonus > 0}
    <span class="clear-bonus">Clear bonus +{clearBonus}</span>
  {/if}
  {#if cheerWords !== null}
    <span class="cheer-words" lang="zh">{cheerWords}</span>
  {/if}
  {#if curseWords !== null}
    <span class="curse-words" lang="zh">{curseWords}</span>
  {/if}
</span>

<style>
  .pop-up {
    --rise: calc(var(--cell-pitch) * var(--rise-cells) * -1);
    display: flex;
    align-items: baseline;
    gap: 0.2em;
    color: var(--color-accent);
    font-size: calc(var(--cell-pitch) * var(--text-cell-share));
    font-weight: 800;
    white-space: nowrap;
    text-shadow:
      0 0 3px var(--color-surface),
      0 0 6px var(--color-surface);
  }

  .points {
    opacity: 0;
    animation: float-up 0.9s ease-out;
  }

  .clear-bonus {
    font-size: 0.8em;
    opacity: 0;
    animation: linger-up var(--cheer-duration) ease-out;
  }

  .cheer-words {
    font-size: 1.6em;
    opacity: 0;
    animation: linger-up var(--cheer-duration) ease-out;
  }

  .curse-words {
    color: var(--color-error);
    font-size: 1.6em;
    opacity: 0;
    animation: linger-up var(--cheer-duration) ease-out;
  }

  @keyframes float-up {
    0% {
      transform: translateY(0) scale(0.8);
      opacity: 0;
    }
    15% {
      transform: translateY(0) scale(1.15);
      opacity: 1;
    }
    100% {
      transform: translateY(var(--rise)) scale(1);
      opacity: 0;
    }
  }

  @keyframes linger-up {
    0% {
      transform: translateY(0) scale(0.8);
      opacity: 0;
    }
    8% {
      transform: translateY(0) scale(1.15);
      opacity: 1;
    }
    70% {
      opacity: 1;
    }
    100% {
      transform: translateY(var(--rise)) scale(1);
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .points {
      animation-name: fade;
    }

    .clear-bonus,
    .cheer-words,
    .curse-words {
      animation-name: linger-fade;
    }
  }

  @keyframes fade {
    15% {
      opacity: 1;
    }
  }

  @keyframes linger-fade {
    8%,
    70% {
      opacity: 1;
    }
  }
</style>
