# M7 CI Minimal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Setiap push/PR ke `main` otomatis menjalankan test backend Laravel (MySQL 8), pemeriksaan statis + unit test frontend, dan E2E Playwright terhadap Laravel + Vite sungguhan, plus dokumentasi operasional dan cara menjalankannya.

**Architecture:** Satu workflow `.github/workflows/ci.yml` dengan tiga job terpisah (`backend`, `frontend`, `e2e`) yang berjalan paralel; `e2e` bergantung pada suksesnya `backend` dan `frontend`. Backend memakai `services: mysql:8.4` GitHub Actions, frontend memakai Node 22 dengan cache npm, E2E memakai MySQL service + `php artisan serve` + `npm run dev` (dikelola `webServer` Playwright yang sudah ada). Tidak ada perubahan kode aplikasi; satu-satunya perubahan kode produksi adalah membuat jalur E2E dapat dikonfigurasi lewat env (`E2E_BACKEND_URL`/`VITE_BACKEND_URL`) supaya CI tidak bergantung pada port publikasi container lerd.

**Tech Stack:** GitHub Actions, PHP 8.5 + Composer 2, MySQL 8.4, Node 22, npm, Vitest 4, Playwright (chromium), Laravel 13 + Sanctum.

**Spec:** `.KaryaLab-Planning/IMPLEMENTATION-LOG.md` (Milestone 7) dan `docs/OPERATIONS.md`

## Global Constraints

- Jangan menghapus jalur legacy `server.mjs` / `railway.json` / `tests/security.test.mjs`; itu pekerjaan terpisah.
- Jangan menambah ESLint/Prettier; cakupan statis frontend tetap `tsc -b --pretty false` (strict). Dokumentasi tidak boleh mengklaim "lint" lulus.
- Versi: PHP `8.5` (sama dengan container lerd), MySQL `8.4`, Node `22` (`package.json` `engines.node` = `>=20`).
- Perintah backend selalu dijalankan dari direktori `backend/` (root gagal: `Could not open input file: artisan`).
- Nama database test: `karyalab_testing` (sudah di `backend/phpunit.xml`).
- `.env` tidak pernah di-commit; CI menyalin `.env.example` lalu menimpa nilai rahasia lewat variabel environment.
- E2E memakai `workers: 1` dan `fullyParallel: false` (sudah diatur); jangan menaikkannya, data uji menumpuk di DB.
- Semua job memakai `permissions: contents: read` dan `concurrency` yang membatalkan run lama pada ref yang sama.
- Jangan mengklaim hasil tes yang tidak benar-benar dijalankan. Log implementasi wajib mencatat bukti lokal dan menyatakan bahwa run CI pertama belum terverifikasi sampai push terjadi.

## Review Focus

- **Rahasia tidak bocor ke log CI:** `.env` CI berisi `APP_KEY` dan password DB dari variabel; langkah yang mencetak env harus tidak ada, dan `backend/.env` tidak boleh ikut ter-commit (`.gitignore` sudah menutupnya) — dijaga oleh test `ci-workflow.test.mjs` (Task 3).
- **Database CI benar-benar MySQL, bukan SQLite diam-diam:** `phpunit.xml` memaksa `DB_CONNECTION=mysql`, tetapi `DB_HOST`/`DB_PORT` datang dari `.env`; bila tidak ditimpa, test menghubungi `lerd-mysql` dan gagal dengan pesan menyesatkan — dijaga oleh test yang membaca workflow (Task 3) dan oleh `scripts/ci-backend.sh` yang mengekspor `DB_HOST=127.0.0.1` (Task 1).
- **E2E CI tidak bisa menjangkau backend:** `php artisan serve --host=0.0.0.0` + `changeOrigin: false` bergantung pada Host header; bila `E2E_BACKEND_URL` diabaikan di CI, Playwright menunggu `/up` sampai timeout 120 s — dijaga oleh test konfigurasi (Task 3) dan oleh verifikasi lokal Task 2.
- **`npm ci` gagal karena lockfile tidak sinkron** setelah penambahan devDependency — dijaga oleh Task 3 langkah verifikasi `npm ci --dry-run`.
- **`playwright install --with-deps` butuh root:** di GitHub runner `ubuntu-latest` ini berjalan dengan `sudo` tersedia; secara lokal tidak. Skrip dokumentasi harus menyebut perbedaan ini agar kontributor tidak terjebak.

---

## File Structure

- `.github/workflows/ci.yml` — definisi tiga job CI. Satu file, karena workflow GitHub harus satu dokumen per pipeline.
- `scripts/ci-backend.sh` — satu sumber kebenaran langkah backend (composer install, siapkan `.env`, key, migrate, phpunit). Dipakai job CI *dan* dapat dijalankan lokal, sehingga CI tidak menduplikasi logika yang berbeda dari mesin developer.
- `scripts/ci-e2e-env.sh` — menyiapkan `backend/.env` untuk server E2E (bukan testing), termasuk `SANCTUM_STATEFUL_DOMAINS` yang memuat `localhost:5173`.
- `tests/ci-workflow.test.mjs` — Node test (tanpa dependency baru, `node --test`) yang mengunci invarian workflow: tiga job ada, MySQL service dipakai, `npm ci`, `tsc -b`, `vitest run`, `playwright test`, tidak ada `server.mjs` di CI, dan `backend/.env` tidak ter-track git.
- `package.json` — tambah script `test:ci` (menjalankan `tests/ci-workflow.test.mjs` + `tests/security.test.mjs`) dan `test:all` (unit + CI guard).
- `playwright.config.ts` — hormati `E2E_BACKEND_URL`/`E2E_FRONTEND_URL` untuk `webServer.command` (port) dan env `VITE_BACKEND_URL`, plus `reuseExistingServer` hanya di lokal.
- `docs/OPERATIONS.md` — cara menjalankan seluruh suite, variabel environment, setup MySQL, prasyarat E2E, dan catatan deploy legacy.
- `README.md` — bagian "Menjalankan" yang menunjuk `docs/OPERATIONS.md` dan ringkasan perintah.
- `.KaryaLab-Planning/IMPLEMENTATION-LOG.md` — entri Milestone 7.

---

### Task 1: Skrip backend CI yang dapat dijalankan lokal

**Files:**
- Create: `scripts/ci-backend.sh`
- Test: `tests/ci-workflow.test.mjs` (dibuat di Task 3; task ini diverifikasi dengan menjalankan skrip)

**Interfaces:**
- Consumes: `backend/.env.example`, `backend/phpunit.xml`.
- Produces: skrip `scripts/ci-backend.sh` yang, dijalankan dari root repo tanpa argumen, menyiapkan `backend/.env` (bila belum ada), menghasilkan `APP_KEY` bila kosong, menimpa `DB_HOST`/`DB_PORT`/`DB_DATABASE`/`DB_USERNAME`/`DB_PASSWORD` dari env (`DB_HOST` default `127.0.0.1`, `DB_DATABASE` default `karyalab_testing`), menjalankan `composer install --no-interaction --prefer-dist --no-progress`, `php artisan migrate --force`, lalu `php artisan test`. Exit code 0 hanya bila semua lulus.

- [ ] **Step 1: Tulis skrip**

Buat `scripts/ci-backend.sh` (mode 755):

```bash
#!/usr/bin/env bash
# Menyiapkan dan menjalankan test backend Laravel.
# Dipakai job `backend` di CI dan dapat dijalankan lokal:
#   DB_PASSWORD=lerd ./scripts/ci-backend.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT/backend"

DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-3306}"
DB_DATABASE="${DB_DATABASE:-karyalab_testing}"
DB_USERNAME="${DB_USERNAME:-root}"
DB_PASSWORD="${DB_PASSWORD:-}"

if [ ! -f .env ]; then
  cp .env.example .env
fi

set_env() {
  local key="$1" value="$2"
  if grep -q "^${key}=" .env; then
    # Ganti baris; delimiter | agar nilai berisi / atau # aman.
    sed -i.bak "s|^${key}=.*|${key}=${value}|" .env && rm -f .env.bak
  else
    printf '%s=%s\n' "$key" "$value" >> .env
  fi
}

set_env DB_CONNECTION mysql
set_env DB_HOST "$DB_HOST"
set_env DB_PORT "$DB_PORT"
set_env DB_DATABASE "$DB_DATABASE"
set_env DB_USERNAME "$DB_USERNAME"
set_env DB_PASSWORD "$DB_PASSWORD"
set_env APP_ENV local
set_env MAIL_MAILER array
set_env QUEUE_CONNECTION sync

if ! grep -q '^APP_KEY=base64:' .env; then
  php artisan key:generate --force
fi

composer install --no-interaction --prefer-dist --no-progress

# Database test harus ada; phpunit.xml memakai DB_DATABASE=karyalab_testing.
php artisan migrate --force

php artisan test "$@"
```

- [ ] **Step 2: Jadikan executable dan jalankan lokal**

Run: `chmod +x scripts/ci-backend.sh && DB_PASSWORD=lerd DB_HOST=127.0.0.1 ./scripts/ci-backend.sh`
Expected: `composer install` selesai, `migrate` OK, lalu ringkasan PHPUnit `45 passed`. Perhatikan: bila `backend/.env` lokal menunjuk `lerd-mysql`, skrip menimpanya menjadi `127.0.0.1` — kembalikan setelah uji dengan `git checkout -- backend/.env 2>/dev/null || true` **hanya bila** `.env` ter-track (tidak, jadi cukup catat bahwa developer perlu mengembalikan manual; dokumentasikan di `docs/OPERATIONS.md`).

- [ ] **Step 3: Commit**

```bash
git add scripts/ci-backend.sh
git commit -m "ci: add backend test script shared by CI and local"
```

---

### Task 2: Playwright menghormati alamat backend/frontend dari env

**Files:**
- Modify: `playwright.config.ts`
- Modify: `e2e/helpers.ts` (hanya bila helper menuliskan URL absolut)
- Test: `tests/ci-workflow.test.mjs` (Task 3)

**Interfaces:**
- Consumes: env `E2E_BACKEND_URL`, `E2E_FRONTEND_URL`.
- Produces: `playwright.config.ts` yang memakai port dari env pada `webServer.command` (backend `--port`, frontend `--port`), meneruskan `VITE_BACKEND_URL` ke proses Vite, dan tetap `reuseExistingServer: !process.env.CI`.

- [ ] **Step 1: Tulis test konfigurasi (gagal dulu)**

Buat `tests/ci-workflow.test.mjs`:

```js
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('workflow CI menjalankan backend, frontend, dan e2e', () => {
  const wf = read('.github/workflows/ci.yml');
  for (const job of ['backend:', 'frontend:', 'e2e:']) {
    assert.ok(wf.includes(job), `job ${job} hilang dari ci.yml`);
  }
  assert.match(wf, /image:\s*mysql:8\.4/);
  assert.ok(wf.includes('scripts/ci-backend.sh'));
  assert.ok(wf.includes('npm ci'));
  assert.ok(wf.includes('tsc -b'));
  assert.ok(wf.includes('vitest run'));
  assert.ok(wf.includes('playwright test'));
  assert.ok(!wf.includes('server.mjs'), 'jalur legacy server.mjs tidak boleh ikut CI');
});

test('workflow CI tidak pernah mencetak rahasia', () => {
  const wf = read('.github/workflows/ci.yml');
  assert.ok(!/echo\s+.*\$?\{\{\s*secrets\./i.test(wf));
  assert.ok(!wf.includes('cat backend/.env'));
});

test('playwright memakai alamat dari env', () => {
  const cfg = read('playwright.config.ts');
  assert.ok(cfg.includes('E2E_BACKEND_URL'));
  assert.ok(cfg.includes('E2E_FRONTEND_URL'));
  assert.ok(cfg.includes('VITE_BACKEND_URL'));
  assert.ok(cfg.includes('reuseExistingServer: !process.env.CI'));
});

test('backend/.env tidak ter-track git', () => {
  const tracked = execFileSync('git', ['ls-files', 'backend/.env'], {
    cwd: new URL('..', import.meta.url).pathname,
    encoding: 'utf8',
  }).trim();
  assert.equal(tracked, '');
  assert.ok(existsSync(new URL('../backend/.env.example', import.meta.url)));
});
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `node --test tests/ci-workflow.test.mjs`
Expected: FAIL — `.github/workflows/ci.yml` belum ada (`ENOENT`) dan/atau asersi `E2E_BACKEND_URL` gagal.

- [ ] **Step 3: Ubah `playwright.config.ts` agar memakai port dari env**

Ganti blok konstanta dan `webServer` menjadi:

```ts
const BACKEND_URL = process.env.E2E_BACKEND_URL ?? 'http://127.0.0.1:8000';
const FRONTEND_URL = process.env.E2E_FRONTEND_URL ?? 'http://localhost:5173';
const BACKEND_PORT = new URL(BACKEND_URL).port || '8000';
const FRONTEND_PORT = new URL(FRONTEND_URL).port || '5173';
```

dan `webServer`:

```ts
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
```

- [ ] **Step 4: Jalankan test, pastikan lolos bagian Playwright**

Run: `node --test tests/ci-workflow.test.mjs --test-name-pattern "playwright"`
Expected: PASS untuk tes `playwright memakai alamat dari env`; tes workflow masih gagal (Task 3).

- [ ] **Step 5: Verifikasi E2E lokal tetap hijau**

Run: `npx playwright test`
Expected: `4 passed` (backend lokal sudah berjalan di 8000 sehingga `reuseExistingServer` dipakai).

- [ ] **Step 6: Commit**

```bash
git add playwright.config.ts tests/ci-workflow.test.mjs
git commit -m "test(e2e): derive webServer ports from env for CI"
```

---

### Task 3: Workflow GitHub Actions tiga job

**Files:**
- Create: `.github/workflows/ci.yml`
- Create: `scripts/ci-e2e-env.sh`
- Modify: `package.json` (scripts `test:ci`, `test:all`)
- Test: `tests/ci-workflow.test.mjs` (sudah dibuat di Task 2)

**Interfaces:**
- Consumes: `scripts/ci-backend.sh` (Task 1), `playwright.config.ts` (Task 2).
- Produces: file `.github/workflows/ci.yml` dengan job `backend`, `frontend`, `e2e`; `scripts/ci-e2e-env.sh` yang menyiapkan `backend/.env` untuk server E2E; `package.json` scripts `test:ci` = `node --test tests/ci-workflow.test.mjs tests/security.test.mjs` dan `test:all` = `npm run typecheck && npm test && npm run test:ci`.

- [ ] **Step 1: Tulis `scripts/ci-e2e-env.sh`**

```bash
#!/usr/bin/env bash
# Menyiapkan backend/.env untuk server E2E (bukan mode testing).
# Dipakai job `e2e` di CI; lokal biasanya memakai backend/.env yang sudah ada.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT/backend"

DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-3306}"
DB_DATABASE="${DB_DATABASE:-karyalab}"
DB_USERNAME="${DB_USERNAME:-root}"
DB_PASSWORD="${DB_PASSWORD:-}"

[ -f .env ] || cp .env.example .env

set_env() {
  local key="$1" value="$2"
  if grep -q "^${key}=" .env; then
    sed -i.bak "s|^${key}=.*|${key}=${value}|" .env && rm -f .env.bak
  else
    printf '%s=%s\n' "$key" "$value" >> .env
  fi
}

set_env APP_ENV local
set_env DB_CONNECTION mysql
set_env DB_HOST "$DB_HOST"
set_env DB_PORT "$DB_PORT"
set_env DB_DATABASE "$DB_DATABASE"
set_env DB_USERNAME "$DB_USERNAME"
set_env DB_PASSWORD "$DB_PASSWORD"
set_env SESSION_DRIVER database
set_env CACHE_STORE database
set_env QUEUE_CONNECTION sync
set_env MAIL_MAILER log
set_env SANCTUM_STATEFUL_DOMAINS "localhost,localhost:5173,127.0.0.1,127.0.0.1:5173"
set_env FRONTEND_URL "http://localhost:5173"

if ! grep -q '^APP_KEY=base64:' .env; then
  php artisan key:generate --force
fi

php artisan migrate:fresh --force --seed
```

- [ ] **Step 2: Tulis `.github/workflows/ci.yml`**

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: ci-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

env:
  NODE_VERSION: '22'
  PHP_VERSION: '8.5'

jobs:
  backend:
    name: Backend (PHPUnit + MySQL)
    runs-on: ubuntu-latest
    services:
      mysql:
        image: mysql:8.4
        env:
          MYSQL_ALLOW_EMPTY_PASSWORD: 'yes'
          MYSQL_DATABASE: karyalab_testing
        ports:
          - 3306:3306
        options: >-
          --health-cmd="mysqladmin ping -h 127.0.0.1 -uroot"
          --health-interval=10s
          --health-timeout=5s
          --health-retries=10
    env:
      DB_HOST: 127.0.0.1
      DB_PORT: '3306'
      DB_DATABASE: karyalab_testing
      DB_USERNAME: root
      DB_PASSWORD: ''
    steps:
      - uses: actions/checkout@v4
      - name: Setup PHP
        uses: shivammathur/setup-php@v2
        with:
          php-version: ${{ env.PHP_VERSION }}
          extensions: mbstring, pdo_mysql, bcmath, intl
          coverage: none
      - name: Cache Composer
        uses: actions/cache@v4
        with:
          path: ~/.cache/composer
          key: composer-${{ runner.os }}-${{ hashFiles('backend/composer.lock') }}
          restore-keys: composer-${{ runner.os }}-
      - name: Install & test
        run: ./scripts/ci-backend.sh

  frontend:
    name: Frontend (typecheck, unit, build)
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: npm
      - run: npm ci
      - run: npm run typecheck
      - run: npm test
      - run: npm run test:ci
      - run: npm run build

  e2e:
    name: E2E (Playwright + Laravel)
    runs-on: ubuntu-latest
    needs: [backend, frontend]
    services:
      mysql:
        image: mysql:8.4
        env:
          MYSQL_ALLOW_EMPTY_PASSWORD: 'yes'
          MYSQL_DATABASE: karyalab
        ports:
          - 3306:3306
        options: >-
          --health-cmd="mysqladmin ping -h 127.0.0.1 -uroot"
          --health-interval=10s
          --health-timeout=5s
          --health-retries=10
    env:
      DB_HOST: 127.0.0.1
      DB_PORT: '3306'
      DB_DATABASE: karyalab
      DB_USERNAME: root
      DB_PASSWORD: ''
      E2E_BACKEND_URL: http://127.0.0.1:8000
      E2E_FRONTEND_URL: http://localhost:5173
      CI: 'true'
    steps:
      - uses: actions/checkout@v4
      - name: Setup PHP
        uses: shivammathur/setup-php@v2
        with:
          php-version: ${{ env.PHP_VERSION }}
          extensions: mbstring, pdo_mysql, bcmath, intl
          coverage: none
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: npm
      - run: npm ci
      - name: Install Composer dependencies
        working-directory: backend
        run: composer install --no-interaction --prefer-dist --no-progress
      - name: Prepare backend environment
        run: ./scripts/ci-e2e-env.sh
      - name: Install Playwright browsers
        run: npx playwright install --with-deps chromium
      - name: Run E2E
        run: npx playwright test
      - name: Upload Playwright report
        if: failure()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: |
            playwright-report/
            test-results/
          retention-days: 7
```

- [ ] **Step 3: Tambah script `package.json`**

Sisipkan setelah `"test:security"`:

```json
    "test:ci": "node --test tests/ci-workflow.test.mjs tests/security.test.mjs",
    "test:all": "npm run typecheck && npm test && npm run test:ci"
```

Pastikan JSON valid (koma sebelumnya sudah ada).

- [ ] **Step 4: Jalankan test guard, pastikan lolos**

Run: `npm run test:ci`
Expected: PASS — semua tes `ci-workflow` dan `security` hijau.

- [ ] **Step 5: Verifikasi lockfile tetap sinkron**

Run: `npm ci --dry-run`
Expected: exit 0 tanpa `EUSAGE`/`lockfile` mismatch.

- [ ] **Step 6: Verifikasi skrip E2E lokal**

Run: `chmod +x scripts/ci-e2e-env.sh && DB_PASSWORD=lerd ./scripts/ci-e2e-env.sh && npx playwright test`
Expected: `migrate:fresh --seed` sukses lalu `4 passed`.

- [ ] **Step 7: Commit**

```bash
git add .github/workflows/ci.yml scripts/ci-e2e-env.sh package.json tests/ci-workflow.test.mjs
git commit -m "ci: add GitHub Actions pipeline for backend, frontend, and E2E"
```

---

### Task 4: Dokumentasi operasional dan README

**Files:**
- Create: `docs/OPERATIONS.md`
- Modify: `README.md`

**Interfaces:**
- Consumes: semua perintah dari Task 1–3.
- Produces: `docs/OPERATIONS.md` dengan bagian: prasyarat, variabel environment, perintah backend, perintah frontend, E2E, CI, dan catatan jalur legacy.

- [ ] **Step 1: Tulis `docs/OPERATIONS.md`**

Isi wajib (bahasa Indonesia, konsisten dengan dokumen lain):

1. **Prasyarat** — PHP 8.5 + Composer, Node 22 + npm, MySQL 8.4, browser Playwright.
2. **Variabel environment** — tabel `VITE_BACKEND_URL`, `E2E_BACKEND_URL`, `E2E_FRONTEND_URL`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `SANCTUM_STATEFUL_DOMAINS` (nilai default + efeknya).
3. **Backend** — `cd backend && composer install`, `cp .env.example .env`, `php artisan key:generate`, `php artisan migrate --seed`, `php artisan serve --host=0.0.0.0 --port=8000`, `php artisan test`; catatan bahwa `php artisan` harus dari `backend/`.
4. **Frontend** — `npm ci`, `npm run dev`, `npm run typecheck`, `npm test`, `npm run build`; catatan tidak ada ESLint sehingga cakupan statis = TypeScript strict.
5. **E2E** — `npx playwright install chromium` (tanpa `--with-deps` butuh root; di CI runner tersedia), `npx playwright test`, env `E2E_*`, dan peringatan bahwa data uji menumpuk di DB (`e2e.siswa.<ts>@example.sch.id`) dan `scripts/ci-e2e-env.sh` melakukan `migrate:fresh --seed` untuk membersihkannya.
6. **CI** — tabel tiga job, pemicu (`push`/`pull_request` ke `main`, `workflow_dispatch`), cara mereproduksi lokal (`DB_PASSWORD=... ./scripts/ci-backend.sh`, `npm run test:all`), dan di mana artefak Playwright diunggah saat gagal.
7. **Jalur legacy** — `server.mjs`, `railway.json`, `tests/security.test.mjs` masih ada untuk deployment lama, **tidak** dijalankan CI aplikasi utama; penghapusan adalah pekerjaan terpisah.
8. **Catatan keamanan** — `.env` tidak pernah di-commit; CI menyuntik nilai lewat env; jangan menambah langkah yang mencetak env.

- [ ] **Step 2: Perbarui `README.md`**

Ganti/isi bagian "Menjalankan" agar menunjuk `docs/OPERATIONS.md`, dan tambahkan daftar perintah singkat:

```bash
cd backend && php artisan test      # 45 test backend
npm run typecheck && npm test       # TypeScript strict + 39 unit test
npm run test:ci                     # guard workflow CI + security legacy
npx playwright test                 # 4 E2E (butuh backend + MySQL)
```

- [ ] **Step 3: Verifikasi tautan**

Run: `grep -n "OPERATIONS.md" README.md docs/OPERATIONS.md`
Expected: README menunjuk `docs/OPERATIONS.md`; file ada.

- [ ] **Step 4: Commit**

```bash
git add docs/OPERATIONS.md README.md
git commit -m "docs: add operations guide and link it from README"
```

---

### Task 5: Verifikasi menyeluruh dan entri log Milestone 7

**Files:**
- Modify: `.KaryaLab-Planning/IMPLEMENTATION-LOG.md`

**Interfaces:**
- Consumes: hasil Task 1–4.
- Produces: entri log Milestone 7 dengan SHA commit dan bukti tes nyata.

- [ ] **Step 1: Jalankan seluruh suite**

```bash
cd backend && php artisan test          # harap: 45 passed
cd .. && npm run typecheck              # harap: bersih
npm test                                # harap: 39 passed
npm run test:ci                         # harap: guard CI + security passed
npm run build                           # harap: sukses
npx playwright test                     # harap: 4 passed
```

- [ ] **Step 2: Tulis entri log**

Tambahkan bagian `## Milestone 7 — CI, Operasional, Dokumentasi` berisi: file yang dibuat, tiga job CI, cara reproduksi lokal, bukti angka tes di atas, dan pernyataan eksplisit: "Run CI pertama di GitHub belum terverifikasi sampai commit ini di-push; status akan dicek lewat `gh run list`."

- [ ] **Step 3: Commit dan push**

```bash
git add .KaryaLab-Planning/IMPLEMENTATION-LOG.md
git commit -m "docs(plan): log M7 CI, ops, and documentation"
git push origin main
```

- [ ] **Step 4: Cek status run CI**

Run: `gh run list --limit 3` (bila `gh` tidak tersedia, lewati dan catat di log)
Expected: satu run untuk commit M7. Bila `gh` tidak ada, jangan mengklaim hasil apa pun.
