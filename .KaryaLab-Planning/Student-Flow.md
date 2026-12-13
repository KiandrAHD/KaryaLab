# Student Flow — KaryaLab

## 1. Registrasi dan verifikasi

```mermaid
flowchart TD
  A["Daftar sebagai Siswa"] --> B["Isi Data Minimum"]
  B --> C["Verifikasi Email"]
  C --> D["Kelengkapan Diperiksa KaryaLab"]
  D --> E["Validasi School Verifier"]
  E --> F{"Hasil Validasi"}
  F -->|Valid| G["Menunggu Persetujuan Akhir Admin"]
  F -->|Revisi| H["Perbaiki Data"]
  H --> E
  F -->|Tidak valid| I["Ditolak / Klarifikasi"]
  G --> J["Admin Final Approval"]
  J --> K["Akun Siswa Aktif"]
```

Email verification tidak sama dengan verifikasi identitas siswa. Admin KaryaLab hanya dapat menyetujui final setelah validasi sekolah memenuhi syarat.

## 2. Dashboard siswa

Menu yang disarankan:
- Ringkasan.
- Profil.
- Karya Saya.
- Tim Saya.
- Undangan.
- Readiness Assessment.
- Kolaborasi.
- Notifikasi.
- Pengaturan Privasi.

## 3. Membuat karya

1. Pilih karya individu atau tim.
2. Isi informasi dasar.
3. Pilih kategori dan tag.
4. Jelaskan masalah, solusi, pengguna sasaran, dan nilai unik.
5. Tambahkan teknologi/metode yang relevan.
6. Tambahkan dokumentasi, demo, atau repository bila sesuai.
7. Tetapkan owner, project leader, dan contributors.
8. Catat pernyataan IP dan aset pihak ketiga.
9. Ajukan self-assessment Readiness Level dan bukti.
10. Simpan draft atau kirim ke moderasi.
11. Tanggapi revisi jika diminta.
12. Setelah disetujui, karya tampil publik.

Tidak semua kategori wajib memiliki repository atau demo. Persyaratan bukti harus relevan terhadap jenis karya.

## 4. Tim dan kontribusi

- Siswa dapat membuat permanent team.
- Siswa dapat membuat flexible project team.
- Undangan harus diterima secara eksplisit.
- Anggota tim tidak otomatis menjadi contributor di semua proyek.
- Setiap proyek mencatat contributor dan kontribusinya.
- Contributor mengonfirmasi keterlibatan sebelum ditampilkan publik.
- Riwayat kontribusi dipertahankan ketika anggota keluar.
- Perubahan owner harus mengikuti persetujuan dan audit.

## 5. Permintaan kolaborasi

1. Siswa menerima notifikasi permintaan.
2. Siswa membaca identitas mitra, jenis, ruang lingkup, durasi, dan syarat.
3. Siswa dapat menerima diskusi awal, menolak, atau meminta klarifikasi.
4. Jika ada pengujian, modifikasi, akses source code, atau penggunaan komersial, sistem meminta persetujuan terpisah dari pihak yang berwenang.
5. Aktivitas dimulai setelah persetujuan yang diperlukan tercatat.
6. Siswa dapat memperbarui progres atau melaporkan masalah.

## 6. Hak dan keselamatan

- Siswa dapat menolak permintaan.
- Penolakan tidak menurunkan Readiness Level.
- Kontak pribadi tidak dibagikan otomatis.
- Siswa di bawah umur mengikuti kebijakan sekolah dan persetujuan wali jika diwajibkan.
- Permintaan yang menekan, tidak relevan, atau mencurigakan dapat dilaporkan.
