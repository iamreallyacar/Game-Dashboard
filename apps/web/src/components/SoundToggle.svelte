<script lang="ts">
  import { getSoundPlayer } from '../audio/sound-player.js';

  const soundPlayer = getSoundPlayer();
  let muted = $state(soundPlayer.muted);

  function toggleSound(): void {
    muted = !muted;
    soundPlayer.setMuted(muted);
  }
</script>

<button type="button" class="button sound-toggle" aria-pressed={muted} onclick={toggleSound}>
  {muted ? 'Sound off. Unmute sound' : 'Sound on. Mute sound'}
</button>

<style>
  .sound-toggle {
    margin-left: auto;
    gap: 0.45rem;
    padding: 0.375rem 0.875rem;
    border-radius: var(--radius-pill);
    background: var(--color-surface-subtle);
    font-size: 0.875rem;
    font-weight: 600;
    box-shadow: none;
  }

  .sound-toggle::before {
    content: '';
    width: 0.5rem;
    height: 0.5rem;
    flex-shrink: 0;
    border-radius: 50%;
    background: var(--color-accent);
  }

  .sound-toggle[aria-pressed='true'] {
    border-color: var(--color-border);
    background: var(--color-surface-recessed);
    color: var(--color-muted);
  }

  .sound-toggle[aria-pressed='true']::before {
    background: var(--color-muted);
    opacity: 0.55;
  }

  .sound-toggle:hover:not(:disabled) {
    border-color: var(--color-accent-border);
    background: var(--color-accent-soft);
    color: var(--color-text);
  }
</style>
