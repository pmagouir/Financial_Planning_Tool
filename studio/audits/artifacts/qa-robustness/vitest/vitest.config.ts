// Throwaway Vitest config for the QA robustness audit. Renders the REAL components in jsdom.
// Run from the repo root: npx vitest run --config studio/audits/artifacts/qa-robustness/vitest/vitest.config.ts
import { defineConfig } from 'vitest/config';
export default defineConfig({
  root: '/Users/prestonmagouirk/Desktop/Financial_Planning_Tool',
  test: {
    environment: 'jsdom',
    environmentOptions: { jsdom: { url: 'http://localhost/' } },
    setupFiles: ['./studio/audits/artifacts/qa-robustness/vitest/setup.ts'],
    include: ['studio/audits/artifacts/qa-robustness/vitest/tests/**/*.test.{ts,tsx}'],
    fileParallelism: false,
  },
});
