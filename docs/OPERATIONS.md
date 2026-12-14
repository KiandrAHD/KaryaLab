# Operasional KaryaLab

Panduan menjalankan, menguji, dan memahami pipeline KaryaLab. Terdiri dari backend Laravel 13 (PHP 8.5, MySQL 8.4) dan frontend React 19 + Vite + TypeScript.

## 1. Prasyarat

| Alat | Versi | Catatan |
| --- | --- | --- |
| PHP + ekstensi | 8.5 (`mbstring`, `pdo_mysql`, `bcmath`, `intl`) | Lokal di repo ini memakai container lerd; shim `php` di PATH meneruskan ke container |
| Composer | 2.x | `backend/composer.lock` adalah sumber kebenaran |
| Node.js | 22 (minimum 20) | Lihat `engines` di `package.json` |
| npm | 10+ | `package-lock.json` di-commit |
| MySQL | 8.4 | Lokal: container `lerd-mysql`, user `root`, password `lerd` |
| Chromium Playwright | terpasang via `npx playwright install chromium` | `--with-deps` butuh root (tersedia di runner CI) |

Tidak ada konfigurasi ESLint di repo. Pemeriksaan statis frontend = TypeScript strict (`tsc -b`), jadi jangan mengklaim "lint" lulus.

## 2. Variabel environment

Frontend (dibaca `vite.config.ts`):

| Variabel | Default | Efek |
| --- | --- | --- |
| `VITE_BACKEND_URL` | `http://127.0.0.1:8000` | Target proxy dev untuk `/api`, `/sanctum`, `/up`. Wajib berakhir tanpa garis miring |

E2E (`playwright.config.ts`):

| Variabel | Default | Efek |
| --- | --- | --- |
| `E2E_BACKEND_URL` | `http://127.0.0.1:8000` | URL `webServer` Laravel; portnya dipakai untuk `php artisan serve` |
| `E2E_FRONTEND_URL` | `http://localhost:5173` | URL Vite; portnya dipakai untuk `npm run dev` |
| `CI` | tidak diset | Bila `true`, `reuseExistingServer` mati dan Playwright memakai server sendiri |

Backend (`backend/.env`, contoh lengkap di `backend/.env.example`):

| Variabel | Default `.env.example` | Catatan |
| --- | --- | --- |
| `DB_HOST` / `DB_PORT` | `lerd-mysql` / `3306` | Ganti `127.0.0.1` bila MySQL berjalan di host |
| `DB_DATABASE` | `karyalab` | Test memakai `karyalab_testing` (dipaksa `backend/phpunit.xml`) |
| `DB_USERNAME` / `DB_PASSWORD` | `root` / (kosong) | Lokal lerd: `root` / `lerd` |
| `SANCTUM_STATEFUL_DOMAINS` | `localhost,localhost:5173,127.0.0.1,127.0.0.1:5173` | Harus memuat origin Vite, jika tidak cookie sesi ditolak |
| `SESSION_DRIVER` | `database` | Butuh tabel `sessions` (dibuat migration) |
| `MAIL_MAILER` | `log` | Registrasi menulis email verifikasi ke `backend/storage/logs/laravel.log` |

`.env` tidak pernah di-commit. Jangan menambah langkah CI yang mencetak isi `.env` atau `env`.

## 3. Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve --host=0.0.0.0 --port=8000
php artisan test
```

- Perintah artisan harus dijalankan dari `backend/`; dari root hasilnya `Could not open input file: artisan`.
- `php artisan serve` wajib `--host=0.0.0.0` bila PHP berjalan di container: alamat `127.0.0.1` di dalam container bukan host.
- Test memakai `RefreshDatabase`, jadi database `karyalab_testing` harus ada dan boleh dihapus kapan saja.
- Konfigurasi DB berbeda antar lingkungan dan itu disengaja: CI (`scripts/ci-backend.sh`) memakai variabel environment yang diekspor skrip, sedangkan lokal memakai `backend/.env` + `DB_DATABASE` dari `backend/phpunit.xml`. Jalankan `DB_HOST=127.0.0.1 ./scripts/ci-backend.sh` untuk meniru CI.
- Seeder demo memakai `DEMO_SEED_PASSWORD` (default `KaryaLab#2026`, hanya untuk lokal).

## 4. Frontend

```bash
npm ci
npm run dev        # http://localhost:5173, proxy /api + /sanctum ke Laravel
npm run typecheck  # tsc -b --pretty false
npm test           # Vitest
npm run build      # tsc -b && vite build
```

Proxy memakai `changeOrigin: false` agar Host tetap `localhost:5173` dan cocok dengan `SANCTUM_STATEFUL_DOMAINS`. Jangan diubah ke `true`; cookie sesi akan ditolak.

## 5. E2E

```bash
# Lokal: JANGAN pakai --with-deps (butuh root/sudo).
npx playwright install chromium
npx playwright test                 # 4 skenario
npx playwright test -g "workspace"  # filter
```

`npx playwright install --with-deps chromium` hanya dipakai di CI: runner `ubuntu-latest` punya `sudo` sehingga dependensi sistem bisa dipasang otomatis. Di mesin lokal tanpa root, perintah itu gagal — pakai perintah tanpa `--with-deps` di atas.

- Playwright menyalakan `php artisan serve` dan `npm run dev` sendiri melalui `webServer` di `playwright.config.ts`; di lokal server yang sudah berjalan dipakai ulang (`reuseExistingServer: !process.env.CI`).
- Skenario memakai database aplikasi (`DB_DATABASE`), bukan database test PHPUnit. Data uji menumpuk: email berbentuk `e2e.siswa.<timestamp>@example.sch.id`.
- Untuk membersihkan, jalankan `scripts/ci-e2e-env.sh` dengan database disposable (default `karyalab_e2e`) — skrip itu melakukan `migrate:fresh --force --seed` dan menyalin ulang `backend/.env` dari `.env.example`. Skrip menolak nama database umum (`karyalab`, `karyalab_testing`, `mysql`, dst.) kecuali `CI_E2E_ALLOW_DESTRUCTIVE=1` diberikan.
- SPA tidak punya URL router: setelah reload halaman kembali ke beranda, jadi skenario harus membuka ulang Ruang Kerja lewat navigasi.

## 6. CI

`.github/workflows/ci.yml` berjalan pada `push` dan `pull_request` ke `main`, serta `workflow_dispatch`. Tiga job paralel, `e2e` menunggu `backend` + `frontend` sukses:

| Job | Isi |
| --- | --- |
| `backend` | MySQL 8.4 service, PHP 8.5, cache Composer, `./scripts/ci-backend.sh` (install, migrate, PHPUnit) |
| `frontend` | Node 22 + cache npm, `npm ci`, `npm run typecheck`, `npm test`, `npm run test:ci`, `npm run build` |
| `e2e` | MySQL 8.4 service (database `karyalab_e2e`), siapkan `.env` lewat `scripts/ci-e2e-env.sh`, `npx playwright install --with-deps chromium`, `npx playwright test`; laporan diunggah sebagai artefak `playwright-report` saat gagal. Job ini **tidak** menyentuh database pengembangan |

Reproduksi lokal:

```bash
npm run test:all                                   # typecheck + Vitest + guard CI/security
./scripts/ci-backend.sh                            # PHPUnit (memakai backend/.env lokal)
DB_HOST=127.0.0.1 DB_PASSWORD= ./scripts/ci-backend.sh   # meniru CI
```

Catatan penting: shim `php` milik lerd tidak meneruskan environment host ke container, sehingga `DB_*` yang diekspor `scripts/ci-backend.sh` hanya berpengaruh di CI (PHP native) atau bila PHP berjalan langsung di host. Lokal, nilai datang dari `backend/.env` dan `backend/phpunit.xml`.

## 7. Jalur legacy

`server.mjs`, `railway.json`, dan `tests/security.test.mjs` adalah server Node lama dan masih ada untuk deployment sebelumnya. Jalur itu **tidak** diuji di CI aplikasi utama (hanya `test:security` yang menjalankannya secara lokal). Penghapusan adalah pekerjaan terpisah yang menunggu konfirmasi pemilik deployment.

## 8. Keamanan

- `.env` di-ignore git; CI menyuntik nilai lewat environment, bukan file ter-commit.
- `tests/ci-workflow.test.mjs` mengunci invarian: tiga job ada, MySQL 8.4 dipakai, `scripts/ci-backend.sh` dipanggil, `server.mjs` tidak masuk CI, `.env` tidak ter-track, dan tidak ada langkah yang mencetak secret.
- Sanctum memakai cookie sesi (first-party). Jangan menyimpan token atau data sensitif di `localStorage`.
