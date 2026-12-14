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
