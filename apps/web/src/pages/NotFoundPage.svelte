<script lang="ts">
  import { routePath } from '../routing/routes.js';
</script>

<section class="panel stack">
  <h1>Page not found</h1>
  <p>There is nothing at this address.</p>
  <div class="button-row">
    <a class="button primary" href={routePath({ page: 'dashboard' })}>Go to the dashboard</a>
  </div>
</section>
