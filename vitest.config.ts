import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // Resolve workspace packages to their TypeScript source during tests, so
    // tests never run against stale build output.
    conditions: ['@231ui/source'],
  },
  ssr: {
    resolve: {
      conditions: ['@231ui/source'],
    },
  },
  test: {
    include: ['packages/*/test/**/*.test.ts', 'tests/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['packages/*/src/**'],
    },
  },
});
