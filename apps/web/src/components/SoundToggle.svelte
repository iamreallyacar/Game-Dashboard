<script lang="ts">
  import { getSoundPlayer } from '../audio/sound-player.js';

  const soundPlayer = getSoundPlayer();
  let muted = $state(soundPlayer.muted);

  function toggleSound(): void {
    muted = !muted;
    soundPlayer.setMuted(muted);
  }
</script>

<!-- Turns every game sound off and on (PL-19). -->
<button
  type="button"
  class="button sound-toggle"
  aria-pressed={muted}
  onclick={toggleSound}
>
  {muted ? 'Sound off. Unmute sound' : 'Sound on. Mute sound'}
</button>

<style>
  .sound-toggle {
    margin-left: auto;
  }
</style>
