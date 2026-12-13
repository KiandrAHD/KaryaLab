# Project Planning — KaryaLab

**Status:** Rencana awal; estimasi durasi dan kapasitas tim belum dikunci.

## 1. Prinsip pelaksanaan

- Jangan mulai coding sebelum kebutuhan kritis dan alur utama disetujui.
- Validasi masalah dengan pengguna nyata.
- Prioritaskan keamanan dan privasi siswa sejak awal.
- Bangun modular monolith dan hindari kompleksitas prematur.
- Deliver secara bertahap dengan acceptance criteria.
- Setiap fitur harus mempunyai pemilik, tujuan, dan cara pengujian.

## 2. Tahapan proyek

### Phase 0 — Product Discovery Closure
Output:
- Keputusan Readiness Framework dan rubrik.
- Daftar stakeholder dan hasil wawancara.
- MVP scope.
- Requirement baseline yang sudah dideduplikasi.
- Risiko dan keputusan terbuka.

### Phase 1 — Product & UX Definition
Output:
- PRD final.
- Persona dan user journey.
- Sitemap dan navigation.
- Wireframe.
- Prototype dan usability review.
- Accessibility baseline.

### Phase 2 — Technical Design
Output:
- Architecture Decision Records (ADR).
- Physical ERD.
- Database schema plan.
- API/route contract.
- RBAC matrix.
- Threat model.
- Deployment plan.
- Backup and restore plan.

### Phase 3 — Foundation
Output:
- Laravel project.
- CI pipeline.
- Authentication.
- Role/permission foundation.
- Audit foundation.
- Environment configuration.
- Test foundation.

### Phase 4 — Core Product
Urutan yang disarankan:
1. Student and partner registration.
2. Verification workflows.
3. Project and team management.
4. Showcase and moderation.
5. Readiness assessment.
6. Partner needs.
7. Rule-based matchmaker.
8. Collaboration workflow.
9. Notifications and analytics.

### Phase 5 — QA and Pilot
Output:
- Functional test.
- Authorization and security test.
- Privacy review.
- Performance baseline.
- UAT dengan siswa, guru, dan mitra.
- Bug triage dan release checklist.

### Phase 6 — Launch and Operations
Output:
- Production deployment.
- Monitoring.
- Backup and restore verification.
- Incident response runbook.
- Admin training.
- User guide.
- Post-launch review.

## 3. MVP boundary

### MVP wajib
- Public showcase dan pencarian dasar.
- Student registration dan verifikasi berlapis.
- Partner registration dan verification.
- Project individual/tim.
- Permanent dan flexible project team.
- Moderasi karya.
- Readiness self-assessment dan curator review versi awal.
- Partner needs dan moderasi.
- Rule-based matchmaker yang explainable.
- Empat jenis kolaborasi dengan workflow dasar.
- Consent record dasar.
- Audit trail, notification, dan report abuse.

### Setelah MVP
- Chat real-time.
- Payment processing.
- E-signature tersertifikasi.
- AI semantic matching.
- Mobile native.
- Integrasi akademik otomatis.
- Advanced analytics.
- Marketplace komersial penuh.

## 4. Validasi lapangan yang disarankan

Sampel awal untuk eksplorasi, bukan angka representatif statistik:
- 8–12 siswa dari beberapa jurusan.
- 2–3 guru/mentor atau pengelola sekolah.
- 3–5 UMKM.
- 1–2 perwakilan industri.

Pertanyaan validasi:
- Bagaimana siswa mempublikasikan karya sekarang?
- Bukti apa yang menunjukkan karya sudah dapat digunakan?
- Apa yang membuat mitra percaya pada karya siswa?
- Bagaimana sekolah ingin memverifikasi siswa?
- Apa kekhawatiran terkait kontak, data, dan keselamatan siswa?
- Bagaimana mitra menjelaskan kebutuhan tanpa memaksakan teknologi?
- Bagaimana pihak-pihak memahami kepemilikan dan izin penggunaan karya?

## 5. Risiko utama

| Risiko | Mitigasi |
|---|---|
| Verifikasi siswa lambat | Verifier utama/cadangan, queue, SLA yang disepakati. |
| Kurator tidak cukup | Rubrik jelas, pelatihan, pembagian kategori. |
| Mitra palsu | Verifikasi proporsional dan moderasi. |
| Eksploitasi siswa | Controlled communication, consent, pelaporan, supervisi. |
| Sengketa hak karya | IP declaration, contributor confirmation, consent record. |
| Match tidak relevan | Explainable scoring, evaluasi manual, tuning bobot. |
| Scope membesar | MVP boundary dan change control. |
| Kebocoran dokumen | Private storage, authorization, audit, retention policy. |

## 6. Definition of Ready

Sebuah fitur siap dikembangkan jika:
- Tujuan bisnis/pengguna jelas.
- User flow disetujui.
- Acceptance criteria tersedia.
- Role dan permission terdefinisi.
- Data yang diproses teridentifikasi.
- Error/edge case utama ditentukan.
- Dependensi diketahui.
- Desain atau kontrak API tersedia bila diperlukan.

## 7. Definition of Done

Fitur selesai jika:
- Implementasi memenuhi acceptance criteria.
- Validasi server-side tersedia.
- Authorization diuji.
- Unit/feature test relevan lulus.
- Tidak ada secret atau data sensitif di log.
- UI mempunyai loading, empty, success, dan error state.
- Dokumentasi diperbarui.
- Migration dan rollback ditinjau.
- Code review selesai.
- Tidak ada bug blocker/critical yang diketahui.

## 8. Milestone dan estimasi

Jangan menetapkan tanggal atau durasi final sebelum diketahui:
- Ukuran dan pengalaman tim.
- Jam kerja yang tersedia.
- Keputusan sekolah.
- Kompleksitas UI/UX.
- Kebutuhan integrasi dan deployment.

Gunakan estimasi berbasis kapasitas tim dan ukuran backlog setelah discovery ditutup.
