import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  base: '/stateloom/demos/svelte-vite/',
  plugins: [svelte()],
});
