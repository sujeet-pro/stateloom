<script setup lang="ts">
import { useSignal } from '@stateloom/vue';
import { count, doubled, increment, decrement, reset } from '../stores/counter';

const countRef = useSignal(count);
const doubledRef = useSignal(doubled);
</script>

<template>
  <div class="card">
    <h2>Counter (signal + computed)</h2>
    <p>
      Count: <strong>{{ countRef }}</strong>
    </p>
    <p>
      Doubled: <strong>{{ doubledRef }}</strong>
    </p>
    <div class="button-group">
      <button @click="decrement">-</button>
      <button @click="reset">Reset</button>
      <button @click="increment">+</button>
    </div>
  </div>
</template>
