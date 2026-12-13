# Database Design & Governance — KaryaLab

## 1. Database yang direncanakan

MySQL sebagai relational database utama. Versi MySQL harus dipilih berdasarkan dukungan hosting dan kompatibilitas Laravel pada saat implementasi.

## 2. Konvensi

- Nama tabel: plural snake_case.
- Nama kolom: snake_case.
- Foreign key: `<entity>_id`.
- Timestamp: UTC disimpan konsisten; konversi ke zona waktu pengguna saat ditampilkan.
- Nominal uang: gunakan DECIMAL, bukan floating point, jika fitur biaya ditambahkan.
- Hindari menyimpan data turunan yang dapat dihitung kecuali ada alasan performa dan mekanisme sinkronisasi.
- Jangan menyimpan password atau token mentah.

## 3. Integritas data

- Gunakan foreign key.
- Gunakan unique index untuk email, slug, token hash, dan kombinasi yang harus unik.
- Gunakan transaksi untuk approval, publication, ownership transfer, dan consent.
- Validasi aturan bisnis di server.
- Jangan mengandalkan validasi frontend.
- Gunakan soft delete secara selektif; data audit dan legal record tidak boleh hilang tanpa kebijakan.

## 4. Indeks awal

Kandidat indeks:
- `users.email` unique.
- `projects.slug` unique.
- `projects.status`, `published_at`, `category_id`.
- `team_members.team_id`, `user_id`, `status`.
- `project_members.project_id`, `user_id`.
- `partner_needs.status`, `partner_organization_id`, `category_id`.
- `collaboration_requests.status`, `partner_organization_id`, `project_id`.
- `student_verifications.status`, `assigned_verifier_id`.
- `moderation_reviews.reviewable_type/reviewable_id` jika memakai polymorphic relation, dengan validasi aplikasi.
- Kolom tanggal untuk dashboard dan antrean.

Indeks harus dikonfirmasi melalui query nyata dan EXPLAIN, bukan ditambahkan secara berlebihan.

## 5. Data pribadi dan dokumen

- Kumpulkan hanya data yang diperlukan.
- Jangan tampilkan NIS/NISN, email, nomor telepon, atau dokumen identitas siswa secara publik.
- Simpan file verifikasi di private storage.
- Gunakan signed/authorized download endpoint.
- Batasi tipe dan ukuran upload.
- Tetapkan retensi dan proses penghapusan.
- Hindari memasukkan data pribadi atau token ke log.

## 6. Audit log

Minimal mencatat:
- Aktor.
- Waktu.
- Objek yang diubah.
- Aksi.
- Hasil.
- Alasan.
- Metadata teknis yang tidak sensitif.

Audit log harus append-oriented dan tidak tersedia untuk pengeditan biasa. Hindari menyimpan password, token, secret, atau isi dokumen sensitif ke dalam log.

## 7. Backup dan pemulihan

- Backup database terjadwal.
- Backup file storage sesuai kebutuhan.
- Enkripsi backup.
- Batasi akses backup.
- Tetapkan retensi.
- Uji restore secara berkala.
- Dokumentasikan Recovery Point Objective (RPO) dan Recovery Time Objective (RTO) setelah kebutuhan operasional diketahui.

## 8. Migration governance

- Setiap perubahan skema melalui migration.
- Migration harus dapat ditinjau dan diuji.
- Seed data produksi tidak boleh berisi akun atau data contoh yang tidak aman.
- Migration destruktif harus memiliki rencana backup dan rollback.
- Jangan menjalankan migration manual yang tidak tercatat.
- Data sensitif tidak boleh digunakan di development tanpa anonimisasi.

## 9. Hal yang belum diputuskan

- Versi MySQL.
- BIGINT vs UUID/ULID.
- Strategi full-text search.
- Retensi dan penghapusan data.
- Backup cadence dan RPO/RTO.
- Kebijakan data sekolah.
- Apakah dibutuhkan pemisahan database atau tenant di masa depan.
