import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  base: '/stateloom/demos/vue-vite/',
  plugins: [vue()],
});
