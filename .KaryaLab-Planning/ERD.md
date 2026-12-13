# Entity Relationship Design (ERD) — KaryaLab

**Status:** Model konseptual; belum menjadi skema migration final.

## 1. Prinsip desain data

- Gunakan primary key konsisten.
- Gunakan foreign key untuk relasi yang jelas.
- Pisahkan status akun, verifikasi, publikasi, dan kolaborasi.
- Simpan histori perubahan yang penting.
- Jangan gunakan satu kolom polymorphic tanpa strategi integritas yang jelas.
- Simpan dokumen sensitif di private storage; database menyimpan metadata dan storage key.
- Hindari menyimpan data pribadi berlebihan.

## 2. Entitas utama

### Identity
- `users`
- `roles`
- `permissions`
- `role_user` atau tabel assignment setara
- `student_profiles`
- `partner_organizations`
- `partner_representatives`
- `student_verifications`
- `partner_verifications`

### Project and Team
- `projects`
- `project_categories`
- `categories`
- `tags`
- `project_tag`
- `teams`
- `team_members`
- `team_invitations`
- `project_members`
- `project_contributions`
- `project_ownership_history`
- `project_ip_declarations`
- `project_assets`

### Readiness
- `readiness_assessments`
- `readiness_assessment_items`
- `readiness_evidence`
- `readiness_reviews`
- `readiness_history`
- `readiness_rubric_versions`

### Partner and matching
- `partner_needs`
- `partner_need_categories`
- `match_runs`
- `match_results`
- `match_score_components`

### Collaboration
- `collaboration_requests`
- `collaboration_participants`
- `collaboration_scopes`
- `collaboration_status_history`
- `collaboration_consents`
- `project_licenses`
- `project_access_grants`
- `collaboration_documents`
- `collaboration_progress`
- `collaboration_reports`

### Platform governance
- `moderation_reviews`
- `notifications`
- `audit_logs`
- `media_files`
- `system_settings`

## 3. ERD konseptual

```mermaid
erDiagram
  USERS ||--o| STUDENT_PROFILES : has
  USERS ||--o{ TEAM_MEMBERS : joins
  USERS ||--o{ TEAM_INVITATIONS : receives
  USERS ||--o{ PROJECT_MEMBERS : contributes
  USERS ||--o{ AUDIT_LOGS : performs
  PARTNER_ORGANIZATIONS ||--o{ PARTNER_REPRESENTATIVES : has
  PARTNER_ORGANIZATIONS ||--o{ PARTNER_NEEDS : submits
  PARTNER_ORGANIZATIONS ||--o{ COLLABORATION_REQUESTS : initiates
  TEAMS ||--o{ TEAM_MEMBERS : contains
  TEAMS ||--o{ PROJECTS : owns
  PROJECTS ||--o{ PROJECT_MEMBERS : includes
  PROJECTS ||--o{ PROJECT_CONTRIBUTIONS : records
  PROJECTS ||--o{ READINESS_ASSESSMENTS : assessed
  PROJECTS ||--o{ PROJECT_IP_DECLARATIONS : declares
  PROJECTS ||--o{ COLLABORATION_REQUESTS : receives
  PARTNER_NEEDS ||--o{ MATCH_RESULTS : matched
  PROJECTS ||--o{ MATCH_RESULTS : recommended
  COLLABORATION_REQUESTS ||--o{ COLLABORATION_STATUS_HISTORY : tracks
  COLLABORATION_REQUESTS ||--o{ COLLABORATION_CONSENTS : requires
  COLLABORATION_REQUESTS ||--o{ COLLABORATION_PROGRESS : updates
  USERS ||--o{ COLLABORATION_CONSENTS : grants
  USERS ||--o{ MODERATION_REVIEWS : reviews
```

## 4. Relasi penting dan catatan

### User dan role
Satu user dapat memiliki beberapa role jika kebijakan mengizinkan. Role assignment harus dapat dibatasi berdasarkan lingkup organisasi atau tugas jika diperlukan.

### Team dan Project
- `teams.team_type`: permanent atau project.
- `team_members` menyimpan periode keanggotaan dan status.
- `projects` mempunyai satu owner administratif utama pada satu waktu.
- `project_members` menyimpan daftar anggota proyek.
- `project_contributions` menyimpan peran dan uraian kontribusi.
- Keanggotaan permanent team tidak otomatis membuat seseorang menjadi contributor di semua proyek.

### Project ownership
Hindari `owner_type` + `owner_id` tanpa foreign key yang dapat menjamin integritas. Pilihan yang disarankan untuk diputuskan pada physical design:
1. `owner_user_id` nullable dan `owner_team_id` nullable dengan CHECK constraint yang memastikan tepat satu terisi; atau
2. tabel `project_owners` dengan relasi eksplisit dan aturan satu owner aktif.

Gunakan `project_ownership_history` untuk mencatat perubahan owner, persetujuan, aktor, waktu, dan alasan.

### Readiness
Setiap assessment harus mengacu pada versi rubrik. Simpan self-assessment, hasil curator, item scoring, evidence, dan history secara terpisah.

### Collaboration consent
Consent harus mengacu pada collaboration, project, pihak pemberi izin, jenis izin, versi ruang lingkup/ketentuan, dan waktu. Jangan hanya menyimpan boolean global.

## 5. Field penting yang disarankan

Nama field final harus disesuaikan pada tahap schema design. Contoh:
- Semua tabel: `id`, `created_at`, `updated_at`.
- Soft delete hanya jika sesuai kebutuhan retensi dan audit.
- Status: enum aplikasi atau lookup table dengan strategi konsisten.
- Histori: `actor_user_id`, `action`, `reason`, `occurred_at`.
- File: `storage_disk`, `storage_path`, `mime_type`, `size_bytes`, `visibility`.

## 6. Hal yang harus ditinjau sebelum migration

- Strategi ID (BIGINT atau UUID/ULID).
- Constraint satu owner aktif.
- Unique constraint untuk email dan slug.
- Foreign key dan delete behavior.
- Soft delete vs hard delete.
- Retensi dokumen verifikasi.
- Multi-role dan scope permission.
- Versioning rubrik dan consent.
- Indeks untuk pencarian katalog dan dashboard.
- Strategi audit log yang tidak dapat diedit sembarang admin.
