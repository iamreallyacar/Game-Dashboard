<script lang="ts">
  import type { NewGameOptionsFormProps } from '../browser-game.js';

  const { onSubmit }: NewGameOptionsFormProps = $props();

  function handleSubmit(event: SubmitEvent): void {
    event.preventDefault();
    onSubmit({});
  }
</script>

<!-- Phase 6 placeholder: the difficulty radios arrive with the Phase 7 implementation. -->
<form class="stack" onsubmit={handleSubmit}>
  <p>Colour Game options are not available yet.</p>
  <button type="submit" class="button primary">Start game</button>
</form>
