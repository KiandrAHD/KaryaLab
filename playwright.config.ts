import { defineConfig, devices } from '@playwright/test';

/**
 * Uji E2E terhadap backend Laravel + frontend Vite yang sesungguhnya.
 * Backend memakai database MySQL lokal (lihat backend/.env) dan server dev
 * mem-proxy /api + /sanctum sehingga cookie sesi Sanctum first-party.
 */
const BACKEND_URL = process.env.E2E_BACKEND_URL ?? 'http://127.0.0.1:8000';
const FRONTEND_URL = process.env.E2E_FRONTEND_URL ?? 'http://localhost:5173';
const BACKEND_PORT = new URL(BACKEND_URL).port || '8000';
const FRONTEND_PORT = new URL(FRONTEND_URL).port || '5173';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: FRONTEND_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // 0.0.0.0 agar dapat dijangkau dari host ketika PHP berjalan di container lerd
      // (port 8000 dipublikasikan lewat `lerd php:ports add 8000`).
      command: `php artisan serve --host=0.0.0.0 --port=${BACKEND_PORT}`,
      cwd: './backend',
      url: `${BACKEND_URL}/up`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: { APP_ENV: 'local' },
    },
    {
      command: `npm run dev -- --port ${FRONTEND_PORT} --strictPort`,
      url: FRONTEND_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: { VITE_BACKEND_URL: BACKEND_URL },
    },
  ],
});