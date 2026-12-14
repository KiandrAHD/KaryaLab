# KaryaLab Implementation Log

Catatan progres permanen. Satu entri per milestone: implementasi, file, migration, hasil test, commit hash, status push, pekerjaan tersisa.

---

## Milestone 1 — Fondasi Laravel + MySQL + Auth/RBAC

**Tanggal:** 2026-12-14
**Status:** selesai & terverifikasi

### Implementasi
- Laravel 13 (`backend/`) dengan MySQL 8.4 `karyalab` via lerd-mysql (`DB_HOST=lerd-mysql`; `127.0.0.1` tidak dapat dipakai dari dalam container FPM).
- Sanctum SPA (session cookie, `statefulApi()`), named rate limiter `api`, alias middleware `role` dan `permission`.
- Skema relasional lengkap: users (ULID, `account_status`), roles/permissions (role_user, permission_role), student_profiles + student_verifications, partner_organizations + representatives + verifications, teams + members + invitations, projects + contributors + media + project_tag, readiness_rubrics/reviews/evidence, partner_needs + capabilities/technologies, collaboration_requests + status_history + consents + consent_permissions + progress, audit_logs (append-only), app_notifications, abuse_reports, moderation_reviews, system_settings, categories, tags.
- Enum domain (`app/Enums/*`) untuk role, status, permission; helper role/permission di `User`.
- Auth: register student, register partner, login (throttle 5/menit per email+IP), logout, current user, email verification (signed link), resend verification, forgot/reset password (broker Laravel, tautan ke `FRONTEND_URL`).
- Seeder: `RolePermissionSeeder`, `CatalogSeeder` (7 kategori, tag, rubric KL-RL-0.9, match weights), `DemoAccountsSeeder` (admin, verifier, curator, student terverifikasi, partner terverifikasi; password dari `DEMO_SEED_PASSWORD`).
- Error handler API konsisten (401/403/404/422/500 tanpa stack trace kecuali APP_DEBUG).

### File baru (utama)
- `backend/database/migrations/2026_12_14_1000xx_*.php` (9 migration domain)
- `backend/app/Models/*` (31 model)
- `backend/app/Enums/*` (11 enum)
- `backend/app/Http/Controllers/Api/AuthController.php`
- `backend/app/Http/Requests/Auth/*`, `backend/app/Http/Resources/*`
- `backend/app/Http/Middleware/EnsureRole.php`, `EnsurePermission.php`
- `backend/app/Services/AuditService.php`, `NotificationService.php`
- `backend/database/seeders/*`
- `backend/tests/Feature/AuthTest.php`, `RbacTest.php`, `backend/tests/Unit/MigrationNamingTest.php`

### Migration
Semua migration `0001_01_01_*` s.d. `2026_12_14_100900_*` berjalan bersih (`php artisan migrate:fresh --seed`). Catatan: dua nama index/FK melebihi batas 64 karakter MySQL dan telah diberi nama eksplisit (`collab_history_request_time_idx`, `consent_perm_consent_fk`).

### Testing
- `php artisan test --filter=AuthTest` → 13 lulus.
- `php artisan test --filter=RbacTest` → 6 lulus (guest 401, role salah 403, admin 200, permission curator, spoofing role di body/header diabaikan, akun suspended 403).
- `php artisan test --filter=MigrationNamingTest` → lulus.
- Database testing terpisah: `karyalab_testing` (phpunit.xml: MySQL, bukan sqlite).

### Pekerjaan tersisa
- Milestone 3: API domain siswa, mitra, verifikator, kurator, admin.
- Milestone 4: proyek, readiness, katalog publik, matchmaker.
- Milestone 5: kolaborasi, consent, governance.
- Milestone 6: integrasi frontend React + Vite proxy.
- Milestone 7: CI/CD, dokumentasi, kesiapan produksi.

---

## Milestone 2-4 — API Domain Workspace, Proyek/Readiness/Katalog, Kolaborasi/Consent/Governance

**Tanggal:** 2026-12-14
**Commit:** d4bec29 (`feat(api): domain workspace APIs, consent enforcement, catalog & matchmaker (M2-M4)`)
**Status:** selesai & terverifikasi (45 test hijau)

### Implementasi
- `ApiController` base (envelope `{data, meta, message}`, paginasi konsisten, helper `authorizeOrFail`).
- Controller API baru: `StudentController`, `PartnerController`, `SchoolVerifierController`, `CuratorController`, `AdminController`, `ProjectController`, `CollaborationController`, `ConsentController`, `NotificationController`, `AbuseReportController`, `PublicCatalogController`, `MatchmakerController`, `WorkspaceController`.
- Resource domain camelCase (`StudentResource`, `PartnerResource`, `ProjectResource`, `NeedResource`, `CollaborationResource`, `ConsentResource`, `TeamResource`, `TeamInvitationResource`, `NotificationResource`, `AuditLogResource`, `AbuseReportResource`, `CategoryResource`) memakai `BaseResource`; `StudentProfileResource`/`PartnerOrganizationResource` lama dihapus.
- Aturan bisnis tetap di `Support/DomainGuard`; controller tidak menduplikasi logika guard.
- **Accepted != Authorized** ditegakkan: `respond` menerima diskusi → `Pending Consent`; status `Authorized` hanya dibuat bersama `Consent Record` aktif (permission, `expires_at` > now, belum dicabut). Pencabutan consent terakhir → `On Hold`; `progress` ke `In Progress` ditolak tanpa consent aktif.
- Katalog publik hanya `Published` + `published_at`; resource memfilter email privat, kode referensi sekolah, dan ringkasan bukti untuk non-pemilik/non-staf.
- Self-Assessed RL tidak pernah otomatis menjadi Verified RL: `verified_readiness_level` hanya diisi kurator; mengubah self-assessment menggugurkan status Verified.
- Karya dengan riwayat (review readiness/kolaborasi) diarsipkan (`Unpublished`), bukan dihapus keras; draft tanpa riwayat boleh dihapus.
- Audit log append-only: tidak ada rute mutasi; hanya admin dapat membaca.
- `/api/workspace` menjadi read-model bootstrap (read-only) pengganti endpoint state monolitik, iris data mengikuti identitas & permission server.
- Seeder `DemoContentSeeder` (6 karya demo, 4 kebutuhan mitra, 3 organisasi contoh, tim) ditandai `is_demo_sample`.

### Perbaikan akar masalah (ditemukan lewat test)
- Model `CollaborationStatusHistory`/`CollaborationProgress` memakai nama tabel singular sesuai migration (Eloquent default jamak → 500).
- `CollaborationPolicy` di-rename `CollaborationRequestPolicy` agar cocok dengan penemuan policy Laravel (sebelumnya semua aksi kolaborasi 403).
- Fixture test membangun role tanpa permission dan tanpa kategori katalog → fixture sekarang menjalankan `RolePermissionSeeder` + `CatalogSeeder` asli, sehingga middleware permission teruji seperti produksi.
- `AuthTest` diselaraskan ke bentuk resource camelCase (`displayName`, `verificationStatus`).

### Testing
- `php artisan test` → 45 lulus, 178 assertion.
- Coverage fitur baru: `WorkspaceApiTest` (profil/privacy owner, undangan tim hanya oleh yang diundang, mitra belum terverifikasi ditolak, verifier/administrator tidak dapat melompati validasi sekolah, katalog menyembunyikan draft), `CollaborationConsentTest` (mitra belum terverifikasi ditolak, Accepted → Pending Consent bukan Authorized, Authorized butuh consent & pencabutan → On Hold, IDOR kolaborasi 404), `ProjectReadinessMatchmakerTest` (self vs verified RL, review kurator, filter & anti-kebocoran katalog, skor matchmaker sama dengan service), `GovernanceAdminApiTest` (verifikasi mitra membuka izin, moderasi karya/kebutuhan terlihat di katalog, laporan penyalahgunaan privat lalu Resolved, audit log baca-saja & tertutup untuk non-admin, bobot matchmaker validasi nol, 401/403).
- `php artisan migrate:fresh --seed` bersih (dev DB).

### Pekerjaan tersisa
- Milestone 5: integrasi frontend React 19 + Vite ke API Laravel (hapus ketergantungan endpoint state monolitik & localStorage bisnis).
- Milestone 6: unit/komponen/E2E Playwright.
- Milestone 7: GitHub Actions, dokumentasi, kesiapan produksi.

---

## Milestone 5 — Integrasi Frontend React ke API Laravel (Sanctum)

**Tanggal:** 2026-12-15
**Commit:** 3862bf7 (`feat(web): replace localStorage state with Laravel API + Sanctum session (M5)`)
**Status:** selesai & terverifikasi (backend 45 test hijau, `tsc -b` + `vite build` bersih)

### Implementasi
- `src/lib/api.ts` — satu-satunya jalur React → Laravel: `credentials: 'include'`, bootstrap `GET /sanctum/csrf-cookie` + header `X-XSRF-TOKEN`, retry sekali pada 419, timeout/abort, `ApiError` terstandar (401/403/404/419/422/5xx, `errors` validasi 422), pembungkus envelope `{data}`.
- `src/lib/contracts.ts` — adapter eksplisit resource Laravel → tipe domain (`adaptWorkspace`, `adaptStudent`, `adaptProject`, `adaptNeed`, `adaptCollaboration`, `adaptTeam`, `adaptAuditLog`, `adaptNotification`, `adaptAbuseReport`, `adaptMatchResult`, `emptyWorkspace`). Nilai tak dikenal dinormalkan (enum fallback, tanggal string, `ReadinessLevel` 1–9).
- `src/auth/AuthContext.tsx` — `AuthProvider` sesi: `/auth/user`, login, logout, register siswa/mitra, kirim ulang verifikasi email, forgot/reset password. `role` = `primary_role` dari server; tidak ada data sensitif di localStorage (hanya preferensi tema).
- `src/store/KaryaLabContext.tsx` — 1.562 baris logika state lokal diganti read-model: `GET /workspace` saat terautentikasi, `/catalog/{projects,needs,partners}` untuk tamu, `refreshWorkspace()` setelah setiap mutasi. Seluruh mutasi memanggil endpoint REST nyata (`/student/*`, `/projects`, `/partner/needs`, `/collaborations/*`, `/verifier/*`, `/curator/*`, `/admin/*`, `/abuse-reports`, `/notifications/read-all`).
- `src/pages/LoginPage.tsx` — halaman masuk sesi (cookie), registrasi mengumpulkan password + konfirmasi dan memanggil `/auth/register/student|partner`.
- Peran aktif = sesi server. Pemilih peran demo dihapus dari `Navbar` (desktop & mobile), footer `App.tsx`, halaman register, dan seluruh workspace; `resetDemoData`, `setActiveStudentId`, `setActivePartnerId`, `verifyStudentEmail` dihapus.
- Matchmaker: skor dihitung server via `GET /matchmaker/rank` (bobot eksperimen dikirim sebagai `weights[...]`), bukan duplikasi algoritma di klien. Panel kalibrasi kini eksperimen baca-saja; perubahan bobot persisten hanya lewat `PUT /admin/matchmaker-config`.
- `vite.config.ts` — proxy dev/preview `/api`, `/sanctum`, `/up` ke `VITE_BACKEND_URL` (default `http://127.0.0.1:8000`) agar cookie Sanctum first-party.
- `src/domain/seedData.ts` (1.006 baris data demo) dihapus; `KaryaLabState` pindah ke `src/domain/types.ts`.
- `backend/app/Http/Resources/StudentResource.php` menambah `profileId` (verifier & admin memakai id profil pada route keputusan).

### Testing
- `cd backend && php artisan test` → 45 lulus, 178 assertion.
- `npx tsc -b` → bersih (strict, `noUnusedLocals`).
- `npm run build` → sukses (peringatan ukuran chunk > 500 kB, bukan error).
- `grep -r "localStorage\|/api/state" src` → hanya komentar preferensi tema; tidak ada state bisnis di browser.

### Pekerjaan tersisa
- Milestone 6: Vitest + React Testing Library untuk `api.ts`/`contracts.ts`/auth flow, dan Playwright E2E terhadap backend Laravel nyata.
- Milestone 7: GitHub Actions (backend + frontend + E2E), dokumentasi operasional, kesiapan produksi.
- Belum diuji otomatis: alur login/registrasi end-to-end di browser (dijadwalkan di Milestone 6).

---

## Milestone 6 — Unit, Integrasi, dan E2E Frontend

**Tanggal:** 2026-12-14
**Commit:** 0300777 (`M6: uji unit, integrasi, dan E2E`)
**Status:** selesai & terverifikasi (backend 45 test, Vitest 39 test, E2E 4 test hijau)

### Implementasi
- Vitest + React Testing Library (`vitest.config.ts`, `src/test/setup.ts`, `jsdom`):
  - `src/lib/api.test.ts` — bootstrap CSRF, header `X-XSRF-TOKEN`, retry 419 sekali, pemetaan `ApiError` (401/403/404/422/5xx), envelope `{data}`.
  - `src/lib/contracts.test.ts` — adapter resource Laravel → tipe domain, normalisasi enum/tanggal/`ReadinessLevel`, `adaptMatchResult`.
  - `src/auth/AuthContext.test.tsx` — sesi awal `/auth/user`, login, logout, registrasi, kegagalan.
  - `src/domain/guards.test.ts` — email ≠ identitas, verifikasi sekolah wajib, admin tidak melompati School Verifier, mitra harus Verified + Active, `Authorized` butuh consent aktif (termasuk consent dicabut/izin kosong), katalog publik menyembunyikan draft & kontributor belum konfirmasi, konstanta matchmaker.
- `tests/domain.test.ts` (mengimpor `src/domain/seedData.ts` yang sudah dihapus) dihapus; `tests/security.test.mjs` tetap dipertahankan untuk jalur legacy `server.mjs`.
- Matchmaker klien: `src/hooks/useMatchmakerRanks.ts` menjadi satu-satunya jalur peringkat (`fetchRank`, `buildRankQuery`, `weightKey`, `useMatchmakerRanks`). `MatchmakerPage`, `HomePage` (4 kebutuhan terbit), dan `FolioShowcaseTabs` (1 kebutuhan aktif) memakai hook yang sama.
- `src/domain/matchmaker.ts` kini hanya menyimpan `DEFAULT_MATCH_WEIGHTS` + `MATCHMAKER_DISCLAIMER`; `evaluateMatch`, `rankProjectsForNeed`, tabel stop-word/sinonim dihapus — server (`MatchmakerService`) satu-satunya penghitung skor.
- `backend/app/Http/Controllers/Api/AuthController.php`: `loginAfterRegistration()` (`session()->regenerate()` + `auth()->guard('web')->login()`) dipanggil di `registerStudent` dan `registerPartner`, sehingga SPA bisa langsung masuk workspace tanpa 401.
- `src/pages/workspaces/StudentWorkspace.tsx` & `PartnerWorkspace.tsx`: penjaga render saat profil sesi belum ada di read-model (`Memuat profil ... dari server...`), diletakkan setelah semua hook agar urutan hook stabil.
- Formulir karya siswa menambah field wajib `#prj-uniq` (`uniqueValue`) dan `#prj-doc` (`documentationSummary`) yang sebelumnya tidak ada sehingga simpan draft selalu 422.
- `package.json` scripts: `test` (vitest run), `test:watch`, `test:e2e` (playwright test), `typecheck` (`tsc -b --pretty false`), `test:security`; `test:domain` (rusak) dihapus.

### E2E (Playwright terhadap Laravel nyata)
- `php artisan serve --host=0.0.0.0 --port=8000` di container PHP (port 8000 dipublikasikan via `lerd php:ports add 8000`), Vite proxy `changeOrigin: false` agar cookie Sanctum first-party.
- `e2e/auth.spec.ts` — tamu diarahkan ke formulir masuk; registrasi siswa → logout → login ulang; kredensial salah tidak membuka workspace.
- `e2e/workspace.spec.ts` — simpan draft karya lewat API, reload, data tetap ada (bukti mutasi server, bukan localStorage).

### Testing
- `cd backend && php artisan test` → 45 lulus, 183 assertion.
- `npx vitest run` → 39 lulus di 4 berkas.
- `npx tsc -b --pretty false` → bersih (berkas `*.test.ts` ikut diperiksa).
- `npm run build` → sukses (`dist/assets/index-*.js` 498,98 kB; peringatan chunk > 500 kB hanya gzip 129,7 kB).
- `npx playwright test` → 4 lulus.
- Tidak ada konfigurasi ESLint di repo, jadi klaim "lint" tidak dibuat; cakupan statis = TypeScript strict.

### Pekerjaan tersisa
- Milestone 7: GitHub Actions (backend + frontend + E2E), dokumentasi operasional, kesiapan produksi.
- Data uji E2E menumpuk di database dev MySQL (email unik `e2e.siswa.<ts>@example.sch.id`); belum ada pembersihan otomatis.

---

## Milestone 7 — CI, Operasional, dan Dokumentasi

**Tanggal:** 2026-12-14
**Commit:** `1365d7c` (CI), `db6d144` (docs), plus commit log ini
**Status:** selesai & terverifikasi lokal; run CI pertama belum terverifikasi sampai commit ini di-push

### Implementasi
- `.github/workflows/ci.yml` — tiga job paralel pada `push`/`pull_request` ke `main` dan `workflow_dispatch`, `permissions: contents: read`, `concurrency: cancel-in-progress`:
  - `backend`: service `mysql:8.4` (+health check `mysqladmin ping`), PHP 8.5 via `shivammathur/setup-php`, cache Composer, lalu `./scripts/ci-backend.sh`.
  - `frontend`: Node 22 + cache npm, `npm ci`, `npm run typecheck`, `npm test`, `npm run test:ci`, `npm run build`.
  - `e2e`: `needs: [backend, frontend]`, service `mysql:8.4`, `npm ci` + `composer install`, `scripts/ci-e2e-env.sh`, `npx playwright install --with-deps chromium`, `npx playwright test`; laporan + `test-results/` diunggah sebagai artefak `playwright-report` saat gagal.
- `scripts/ci-backend.sh` — satu jalur backend untuk CI dan lokal: mengekspor `DB_*`/`APP_ENV`/`MAIL_MAILER`/`QUEUE_CONNECTION` sebagai environment proses (tidak menyunting `backend/.env`), membuat `.env` dari `.env.example` + `key:generate` bila belum ada, `composer install`, `php artisan migrate --force`, `php artisan test`.
- `scripts/ci-e2e-env.sh` — menyiapkan `backend/.env` untuk server E2E: menyalin `.env.example`, menimpa koneksi DB, `SANCTUM_STATEFUL_DOMAINS`, `FRONTEND_URL`, `key:generate`, lalu `migrate:fresh --force --seed`. Bersifat destruktif terhadap `DB_DATABASE` (diberi peringatan di kepala skrip dan di dokumen).
- `playwright.config.ts` — port `webServer` diturunkan dari `E2E_BACKEND_URL`/`E2E_FRONTEND_URL` (`BACKEND_PORT`/`FRONTEND_PORT`), bukan hardcode 8000/5173; `reuseExistingServer` tetap hanya lokal.
- `tests/ci-workflow.test.mjs` — guard gaya Node test (tanpa dependency baru): tiga job ada, `mysql:8.4`, `scripts/ci-backend.sh`, `npm ci`, `npm run typecheck`, `npm test`, `playwright test`, `server.mjs` tidak masuk CI, tidak ada langkah mencetak secret, `.env` tidak ter-track, dan port Playwright berasal dari env.
- `package.json` — `test:ci` (`node --test tests/ci-workflow.test.mjs tests/security.test.mjs`) dan `test:all` (`typecheck` + Vitest + `test:ci`).
- `docs/OPERATIONS.md` + README — prasyarat, tabel variabel environment, perintah backend/frontend/E2E, tabel tiga job CI, cara reproduksi lokal, peringatan shim `php` lerd tidak meneruskan env host, catatan jalur legacy `server.mjs`/`railway.json` (tidak diuji CI aplikasi utama), dan aturan keamanan `.env`.

### Testing
- `cd backend && php artisan test` → 45 lulus, 183 assertion.
- `npx tsc -b --pretty false` → bersih.
- `npx vitest run` → 39 lulus (4 berkas).
- `npm run test:ci` → 5 lulus (`ci-workflow` 4 + security legacy 1).
- `npm run build` → sukses.
- `npx playwright test` → 4 lulus.
- `./scripts/ci-backend.sh` dijalankan lokal dengan `backend/.env` byte-identik sebelum/sesudah (`diff` bersih) → 45 lulus.
- `scripts/ci-e2e-env.sh` diverifikasi pada database disposable `karyalab_e2e_verify` (migrate + seed sukses, lalu DB di-drop) sehingga data development tidak tersentuh.
- `npm ci --dry-run` → exit 0 (lockfile sinkron).

### Pekerjaan tersisa
- Run CI pertama di GitHub belum terverifikasi sampai commit ini di-push; cek dengan `gh run list --limit 3`.
- Penghapusan jalur legacy (`server.mjs`, `railway.json`, `tests/security.test.mjs`) menunggu konfirmasi pemilik deployment.
- Data uji E2E masih menumpuk di database aplikasi dev; pembersihan otomatis belum dibuat.

### Verifikasi CI nyata (run pertama di GitHub)

Run `49248970274` **gagal**. Dua bug pada skrip CI ditemukan dan diperbaiki, bukan diakali dengan melemahkan test:

1. `scripts/ci-backend.sh` memanggil `php artisan key:generate` sebelum `composer install`, sehingga runner bersih gagal dengan `Failed opening required 'backend/vendor/autoload.php'`. Lokal tidak terlihat karena `vendor/` sudah ada. Perbaikan (`a150486`): `composer install` dijalankan lebih dulu, dan `tests/ci-workflow.test.mjs` sekarang mengunci urutan tersebut. Jalur runner bersih diverifikasi lokal dengan me-rename `backend/vendor` lalu menjalankan skrip (45 test lulus) sebelum `vendor` dipulihkan.
2. `scripts/ci-backend.sh` mengekspor `APP_ENV=local`. PHPUnit tidak memaksa env dari `phpunit.xml`, jadi `APP_ENV=local` menang dan test login dijalankan dengan konfigurasi non-testing → `419` (CSRF). Root cause dipastikan dengan mengubah `APP_ENV` di `phpunit.xml` menjadi `local` secara lokal (reproduksi 419 persis), lalu dipulihkan. Perbaikan (`c68ff85`): skrip hanya mengekspor `DB_*`; `APP_ENV`/`MAIL_MAILER`/`QUEUE_CONNECTION` diserahkan ke `phpunit.xml`, dengan guard test baru.

Run `49251774988` dan `49252904702` **sukses**: job `Backend (PHPUnit + MySQL)`, `Frontend (typecheck, unit, build)`, dan `E2E (Playwright + Laravel)` hijau (E2E `4 passed`). `e7ab40a` menaikkan action resmi ke runtime Node 24 (`checkout@v6`, `setup-node@v7`, `cache@v5`) sehingga peringatan deprecation Node 20 hilang.

Job `e2e` memakai database terpisah `karyalab_e2e`, dan `scripts/ci-e2e-env.sh` menolak menjalankan `migrate:fresh` pada `karyalab`, `karyalab_testing`, `mysql`, `information_schema`, `performance_schema`, `sys` kecuali `CI_E2E_ALLOW_DESTRUCTIVE=1` diberikan — menjaga data pengembangan.
