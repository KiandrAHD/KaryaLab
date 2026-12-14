import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Konfigurasi Vite KaryaLab.
 *
 * Backend Laravel berjalan terpisah (default http://127.0.0.1:8000). Di mode
 * pengembangan seluruh request /api dan /sanctum diproksikan ke Laravel
 * sehingga cookie sesi Sanctum tetap first-party (tanpa CORS lintas situs).
 *
 * Atur VITE_BACKEND_URL untuk mengarahkan proxy ke alamat Laravel lain.
 * Konfigurasi uji Vitest terpisah di vitest.config.ts.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backendUrl = (env.VITE_BACKEND_URL || process.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

  const proxy = {
    target: backendUrl,
    changeOrigin: false, // pertahankan Host (localhost:5173) agar cocok dengan SANCTUM_STATEFUL_DOMAINS
    secure: false,
    cookieDomainRewrite: '',
  };

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      strictPort: false,
      proxy: {
        '/api': proxy,
        '/sanctum': proxy,
        '/up': proxy,
      },
    },
    preview: {
      port: 4173,
      proxy: {
        '/api': proxy,
        '/sanctum': proxy,
        '/up': proxy,
      },
    },
  };
});
