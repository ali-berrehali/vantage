import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    // Playwright E2E specs live in e2e/ and run with `npm run test:e2e`;
    // Vitest must not collect them (they import @playwright/test).
    exclude: [
      'node_modules/**',
      'dist/**',
      'coverage/**',
      '.git/**',
      'e2e/**',
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/test/**', 'src/main.tsx'],
      thresholds: {
        // Data-layer bar from the Phase 2 plan: >=80% on src/data.
        lines: 80,
        functions: 80,
        statements: 80,
        branches: 70,
      },
    },
  },
})
