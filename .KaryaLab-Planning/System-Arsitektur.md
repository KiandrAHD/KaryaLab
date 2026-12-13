# System Architecture — KaryaLab

**Status:** Arsitektur konseptual pra-development

## 1. Prinsip arsitektur

1. Modular monolith sebagai arsitektur awal.
2. Server-side authorization untuk setiap aksi.
3. Pemisahan domain dan tanggung jawab.
4. Data sensitif tidak disajikan melalui endpoint publik.
5. Semua workflow penting mempunyai status dan histori.
6. Proses kritis menggunakan transaksi database.
7. Integrasi eksternal dibatasi melalui adapter/service.
8. Hindari microservices sebelum ada kebutuhan operasional yang nyata.

## 2. Gambaran sistem

```mermaid
flowchart TB
  U["Pengunjung / Siswa / Mitra / Admin"] --> WAF["HTTPS / Reverse Proxy"]
  WAF --> APP["Laravel Web Application"]
  APP --> AUTH["Authentication & Authorization"]
  APP --> MOD["Domain Modules"]
  MOD --> DB[("MySQL")]
  MOD --> FS["Private File Storage"]
  MOD --> Q["Queue"]
  Q --> MAIL["Email Provider"]
  Q --> NOTIF["Notification Delivery"]
  MOD --> AUDIT["Audit Trail"]
  APP --> OBS["Logs / Monitoring"]
```

## 3. Modul domain

| Modul | Tanggung jawab |
|---|---|
| Identity & Access | Akun, autentikasi, role, permission, sesi. |
| Student Verification | Email, validasi sekolah, persetujuan akhir. |
| Partner Management | Organisasi, perwakilan, verifikasi mitra. |
| Showcase | Karya publik, kategori, pencarian, halaman detail. |
| Project & Team | Proyek, tim, anggota, kontribusi, ownership record. |
| Readiness | Self-assessment, evidence, review kurator, history. |
| Partner Needs | Kebutuhan bisnis dan moderasi. |
| Matchmaker | Scoring, rekomendasi, explanation. |
| Collaboration | Request, consent, scope, progress, dispute. |
| Moderation | Review karya, kebutuhan, akun, laporan. |
| Notification | Email dan notifikasi dalam aplikasi. |
| Audit & Analytics | Jejak tindakan dan agregasi metrik. |

## 4. Batas kepercayaan

- Pengunjung publik hanya boleh mengakses data yang ditandai publik dan telah disetujui.
- Siswa hanya mengelola akun, karya, tim, dan kolaborasi yang menjadi kewenangannya.
- Mitra hanya mengakses organisasi dan request miliknya.
- School Verifier hanya melihat data yang diperlukan untuk validasi siswa yang ditugaskan.
- Curator hanya mengakses karya dan bukti yang ditugaskan.
- Admin memiliki akses berdasarkan role dan tugas, bukan akses universal tanpa audit.
- Super Admin memiliki kewenangan konfigurasi paling tinggi dan wajib diaudit.
- File privat tidak boleh memiliki URL publik permanen.

## 5. Pola request

1. Browser mengirim request HTTPS.
2. Laravel memeriksa session/authentication.
3. Middleware memeriksa role atau konteks akses umum.
4. Controller memvalidasi request melalui Form Request.
5. Policy memeriksa hak akses pada resource tertentu.
6. Action/service menjalankan aturan bisnis.
7. Database transaction digunakan bila ada beberapa perubahan yang harus atomik.
8. Event/job dijalankan setelah transaksi berhasil bila sesuai.
9. Response hanya mengandung field yang boleh dilihat pemohon.

## 6. Event dan proses asynchronous

Kandidat event:
- StudentRegistered.
- StudentEmailVerified.
- StudentSchoolValidationRequested.
- StudentIdentityValidated.
- StudentAccountApproved.
- PartnerSubmittedForVerification.
- ProjectSubmittedForReview.
- ProjectPublished.
- ReadinessSubmitted.
- ReadinessReviewed.
- PartnerNeedPublished.
- CollaborationRequestSubmitted.
- CollaborationConsentRecorded.
- CollaborationStatusChanged.

Email, notifikasi, dan pekerjaan berat sebaiknya menggunakan queue. Event tidak boleh menjadi alasan melewati validasi atau otorisasi.

## 7. Keamanan

- Password hashing dengan mekanisme Laravel yang direkomendasikan.
- MFA dipertimbangkan untuk administrator.
- Rate limit pada login, registrasi, reset password, invitation, dan form publik.
- CSRF protection untuk form berbasis session.
- Validasi MIME, ukuran, ekstensi, dan scanning file upload.
- Private storage untuk dokumen verifikasi dan bukti terbatas.
- Proteksi IDOR melalui Policy dan query scoping.
- Output escaping untuk mencegah XSS.
- Query menggunakan ORM/query builder atau parameter binding.
- Secret tidak boleh dicatat ke log.
- Audit untuk perubahan role, verifikasi, publikasi, lisensi, akses, dan status sengketa.

## 8. Integrasi eksternal

Integrasi potensial:
- SMTP/email delivery.
- Object storage.
- Error monitoring.
- Search engine khusus.
- Sistem akademik sekolah, hanya jika disetujui dan tersedia.
- Repository eksternal seperti GitHub sebagai tautan; jangan menganggap repository publik sebagai bukti kepemilikan.

Semua integrasi harus mempunyai timeout, penanganan kegagalan, retry terbatas, dan pencatatan yang aman.

## 9. Deployment konseptual

```text
Internet
  |
HTTPS Reverse Proxy (Nginx)
  |
Laravel Application / PHP-FPM
  |---- MySQL
  |---- Private File Storage
  |---- Queue Worker
  |---- Scheduler
  |---- SMTP / External Services
  |
Logs, Monitoring, Backups
```

Untuk MVP, satu aplikasi modular monolith dapat berjalan pada satu server dengan database terkelola atau server database terpisah sesuai kapasitas dan anggaran.

## 10. Keputusan arsitektur yang harus dikonfirmasi

- Model hosting dan lingkungan staging/production.
- Strategi storage.
- Strategi backup dan disaster recovery.
- Provider email.
- Kebutuhan Redis.
- Search engine.
- Integrasi sistem sekolah.
- Kebutuhan MFA administrator.
