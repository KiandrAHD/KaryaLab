# KaryaLab Laravel Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mengganti backend state Node dengan Laravel API aman berbasis MySQL tanpa merusak React frontend.

**Architecture:** Laravel modular monolith di `backend/`, Sanctum session-cookie untuk React SPA, MySQL sebagai satu sumber data bisnis. Endpoint dipisah per domain; Policies, Form Request, service transaksi, resource API menjaga authorization dan data privat.

**Tech Stack:** PHP 8.5, Laravel 13, Sanctum 4, MySQL 8.4, React 19, TypeScript, Vite.

**Spec:** `.KaryaLab-Planning/PRD.md`, `.KaryaLab-Planning/ERD.md`, `.KaryaLab-Planning/Database.md`, `.KaryaLab-Planning/System-Arsitektur.md`, `.KaryaLab-Planning/Agents.md`.

## Global Constraints

- PHP >= 8.3; Laravel 13; MySQL 8.4; InnoDB + utf8mb4.
- React existing dipertahankan; localStorage hanya untuk preferensi UI.
- Role, permission, ownership, status, consent divalidasi server-side.
- `Accepted` tidak pernah setara `Authorized`; consent aktif dan valid wajib.
- Tidak ada memory fallback produksi, endpoint monolitik `/api/state`, atau secret dalam Git.
- Semua migration non-destruktif; audit log append-only; test berjalan sebelum commit/push.

## Review Focus

- Request memakai role dari body/header: role harus selalu dari role DB/session; test RBAC 403.
- Project ID milik siswa lain: Policy mengembalikan 403; test ownership.
- Partner belum `Verified`: create need/collaboration mengembalikan 403; test status.
- Consent kedaluwarsa/dicabut: authorization ditolak; test transisi status.
- Data privat siswa/dokumen: public API tidak menyertakan email/reference/file private; test response shape.

---

### Task 1: Foundation Laravel dan MySQL

**Files:** `backend/.env.example`, `backend/bootstrap/app.php`, `backend/routes/api.php`, `backend/database/migrations/*`.

**Interfaces:** menghasilkan database `karyalab`, Sanctum `statefulApi`, schema relasional dan middleware `role`, `permission`.

- [x] Create database `karyalab` charset/collation utf8mb4.
- [x] Scaffold Laravel 13 and install Sanctum.
- [x] Write migrations roles, profiles, projects, needs, collaboration, governance.
- [ ] Run `php artisan migrate:fresh --seed` and inspect FKs/indexes.
- [ ] Commit foundation.

### Task 2: Identity, Auth, RBAC

**Files:** `backend/app/Models/User.php`, `backend/app/Models/{Role,Permission,*Profile}.php`, `backend/app/Http/Controllers/Api/AuthController.php`, `backend/app/Http/Requests/Auth/*`, `backend/app/Policies/*`, `backend/tests/Feature/AuthTest.php`.

**Interfaces:** `POST /api/auth/register-student`, `POST /api/auth/register-partner`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/user`.

- [ ] Write auth/RBAC feature tests, including request role spoofing.
- [ ] Implement model relationships, role seeder, password hashing, email verification, reset broker, Sanctum session routes.
- [ ] Run `php artisan test --filter=Auth`.
- [ ] Commit authentication.

### Task 3: Student and Partner domain APIs

**Files:** student/partner controllers, requests, policies, resources, services, feature tests.

**Interfaces:** profile, verification queues, team/invitation, partner profile and need endpoints.

- [ ] Write tests for student lifecycle and verified-partner restriction.
- [ ] Implement transactional services and endpoints.
- [ ] Run focused tests then commit.

### Task 4: Projects, readiness, public discovery, matchmaker

**Files:** project/readiness controllers, `MatchmakerService`, resources, tests.

**Interfaces:** `/api/projects`, `/api/matchmaker`, `/api/projects/{project}/readiness`.

- [ ] Write ownership, moderation, separate self/verified RL tests.
- [ ] Implement project CRUD, curator workflow, public-safe resources, explainable rule matching.
- [ ] Run tests and commit.

### Task 5: Collaboration, consent, governance

**Files:** collaboration/admin/notification controllers, `CollaborationService`, policies, tests.

**Interfaces:** collaboration request, decision, consent, revoke, progress, audit/report/notification APIs.

- [ ] Write Accepted/Authorized/expired-consent tests.
- [ ] Implement transaction guarded state transitions, notifications, append-only audit records.
- [ ] Run tests and commit.

### Task 6: React API migration

**Files:** `src/store/KaryaLabContext.tsx`, auth UI components/pages, Vite proxy config, frontend tests.

**Interfaces:** cookie-based API client and server-provided authenticated user/role.

- [ ] Write integration tests for auth bootstrap and mutation error handling.
- [ ] Replace business localStorage state and simulated role switching with API calls/session identity.
- [ ] Build and browser-test critical flows.
- [ ] Commit.

### Task 7: Production readiness

**Files:** CI workflow, health endpoint, backup scripts, docs, `IMPLEMENTATION-LOG.md`.

- [ ] Write CI and operational validation tests.
- [ ] Add GitHub Actions, local-development, API/auth/security/migration/testing/deployment docs.
- [ ] Run full backend/frontend/E2E suites and commit/push.

## Self-Review

Coverage: Tasks 1–7 map schema/auth/RBAC, domain workflows, frontend integration, QA, CI, docs, and operations. External policy decisions (school identity source, guardian consent legal requirements, rubric thresholds, production SMTP/storage/hosting) remain configuration/governance items; code does not invent them.
