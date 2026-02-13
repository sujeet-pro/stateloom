import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    conditions: ['development', 'browser'],
  },
  test: {
    globals: true,
    deps: {
      optimizer: {
        ssr: {
          exclude: ['solid-js'],
        },
      },
    },
    coverage: {
      provider: 'v8',
      thresholds: {
        statements: 95,
        branches: 95,
        functions: 95,
        lines: 95,
      },
    },
  },
});
