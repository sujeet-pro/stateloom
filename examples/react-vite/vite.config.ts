import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: '/stateloom/demos/react-vite/',
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
  },
});
