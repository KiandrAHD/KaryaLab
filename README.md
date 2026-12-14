# KaryaLab: Student Innovation Showcase & Industry Collaboration

Aplikasi web **KaryaLab** untuk **SMK Telkom Purwokerto** yang dibangun mengikuti dokumen perencanaan [`.KaryaLab-Planning/`](.KaryaLab-Planning/README.md) (`KL-PD-001`) dengan tema **SDG 9: Industry, Innovation, and Infrastructure** dan database relasional **MySQL** di Railway.

## Fitur Utama yang Diimplementasikan

1. **Public Discovery & Showcase:** Katalog karya lintas jurusan yang hanya menampilkan karya berstatus `Published` (filter kategori, jurusan, pencarian teks, dan minimum `Verified Readiness Level`), detail karya lengkap dengan perlindungan privasi siswa, daftar kebutuhan mitra, serta direktori mitra terverifikasi.
2. **Readiness Level Transparan (RL1 sampai RL9):** Memisahkan visualisasi `Self-Assessed RL` dari `Curator-Verified RL` pada meter 9-langkah, riwayat kurasi, dan penegasan bahwa skala ini merupakan evaluasi internal (bukan sertifikasi TRL resmi).
3. **Rule-Based Explainable Matchmaker:** Mencocokkan kebutuhan mitra terpublikasi dengan karya terpublikasi memakai lima bobot hipotesis awal (Problem Fit 35%, Feature Fit 25%, Technology Fit 15%, Readiness 15%, Target-User Fit 10%), lengkap dengan rincian skor, alasan kecocokan, celah evaluasi, serta kalibrasi bobot langsung.
4. **Alur Multi-Peran & Guard Otorisasi:**
   - **Siswa:** Registrasi mandiri, verifikasi email, tim permanen dan tim proyek fleksibel, penerimaan undangan eksplisit, pengajuan karya, tanggapan kolaborasi, dan pencatatan **Consent Record** terpisah (`Accepted` tidak otomatis sama dengan `Authorized`).
   - **Mitra UMKM/Industri:** Status akun terpisah dari status organisasi (`Pending Review` terkunci dari publikasi kebutuhan dan kolaborasi sampai `Verified`), pengajuan kebutuhan berbasis masalah, dan 4 jenis permintaan kolaborasi.
   - **School Verifier:** Antrean validasi identitas dengan prinsip akses minimum (*least privilege*); persetujuan meneruskan akun ke `Awaiting Final Approval` oleh Admin.
   - **Readiness Curator:** Penilaian bukti lintas kategori dan penetapan `Verified RL` dengan alasan tertulis.
   - **Platform Admin:** Final approval siswa (tidak dapat melompati School Verifier), verifikasi mitra, moderasi karya dan kebutuhan, penyelesaian laporan penyalahgunaan, serta **Audit Log** (*append-only*).

## Database MySQL & Konvensi Perencanaan

Database memakai **MySQL 8.4** sesuai `.KaryaLab-Planning/Database.md` dan `.KaryaLab-Planning/ERD.md` dengan penamaan tabel plural `snake_case` serta transaksi ACID pada backend Laravel:
- `student_profiles`
- `partner_organizations`
- `projects`
- `partner_needs`
- `collaboration_requests`
- `audit_logs`
- `app_state`

> Catatan runtime: layer aplikasi adalah **Laravel 13 (PHP 8.5) + MySQL** dengan frontend **React 19 + TypeScript + Vite + Tailwind CSS**. Autentikasi memakai sesi cookie Sanctum; tidak ada state bisnis di `localStorage`. `server.mjs` + `railway.json` adalah jalur legacy deployment lama dan tidak dipakai aplikasi saat ini.

## Menjalankan Secara Lokal

Panduan lengkap (variabel environment, MySQL, E2E, CI): [`docs/OPERATIONS.md`](docs/OPERATIONS.md).

```bash
cd backend && composer install && php artisan migrate --seed
cd .. && npm ci

cd backend && php artisan test      # 45 test backend
npm run typecheck && npm test       # TypeScript strict + 39 unit test
npm run test:ci                     # guard workflow CI + security legacy
npx playwright test                 # 4 E2E (butuh backend + MySQL)

npm run dev                         # http://localhost:5173 + proxy ke Laravel
```

CI: `.github/workflows/ci.yml` menjalankan job `backend`, `frontend`, dan `e2e` pada setiap push/PR ke `main`.
