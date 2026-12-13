<script lang="ts">
  import type { NewGameOptionsFormProps } from '../browser-game.js';

  const { onSubmit }: NewGameOptionsFormProps = $props();

  function handleSubmit(event: SubmitEvent): void {
    event.preventDefault();
    onSubmit({});
  }
</script>

<form class="stack" onsubmit={handleSubmit}>
  <button type="submit" class="button primary">Start game</button>
</form>
