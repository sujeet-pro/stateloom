<script lang="ts">
  import { count$, doubled$, increment, decrement, reset } from './stores/counter';
</script>

<div class="card">
  <h2>Counter (signal + computed)</h2>
  <p>Count: <strong>{$count$}</strong></p>
  <p>Doubled: <strong>{$doubled$}</strong></p>
  <div class="button-group">
    <button on:click={decrement}>-</button>
    <button on:click={reset}>Reset</button>
    <button on:click={increment}>+</button>
  </div>
</div>
