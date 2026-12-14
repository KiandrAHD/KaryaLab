import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

/**
 * Konfigurasi uji unit/komponen (Vitest + jsdom).
 * Uji E2E Playwright terpisah di playwright.config.ts.
 */
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
  },
});
