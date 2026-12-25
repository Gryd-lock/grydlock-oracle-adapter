import { defineConfig } from 'vitest/config';

/**
 * Vitest configuration used by Stryker's vitest runner (`npm run test:mutation`).
 *
 * The main vitest config pins `execArgv: ['--expose-gc']` on the worker pool.
 * Stryker's vitest runner forces the `threads` pool, and worker_threads cannot
 * be combined with that V8 flag — the run hangs. This dedicated config therefore
 * uses the threads pool explicitly, restricts it to a single thread, and skips
 * the benchmark suite, which is not meaningful under mutation testing.
 */
export default defineConfig({
  test: {
    pool: 'threads',
    poolOptions: {
      threads: {
        singleThread: true,
      },
    },
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/benchmarks/**', 'node_modules/**'],
  },
});
