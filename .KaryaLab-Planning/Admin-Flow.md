# Platform Admin Flow — KaryaLab

## 1. Tanggung jawab admin

- Meninjau kelengkapan pendaftaran siswa.
- Melakukan persetujuan akhir akun setelah validasi sekolah.
- Memoderasi karya.
- Memoderasi kebutuhan mitra.
- Mengelola kategori, tag, dan konfigurasi konten.
- Mengelola laporan penyalahgunaan dan sengketa.
- Memantau SLA dan antrean kerja.
- Menjaga audit trail dan keamanan operasional.

Admin tidak boleh mengambil alih kewenangan pemegang hak karya atau mengubah Readiness Level tanpa proses kurator yang benar.

## 2. Dashboard admin

Menu yang disarankan:
- Overview.
- Student Verification.
- Partner Verification.
- Project Moderation.
- Partner Need Moderation.
- Readiness Review Queue (bila admin juga diberi role curator, tetap gunakan konteks role).
- Collaboration & Reports.
- Categories & Tags.
- Users & Roles.
- Audit Logs.
- System Settings.

## 3. Alur persetujuan siswa

```mermaid
flowchart TD
  A["Pendaftaran dan Email Terverifikasi"] --> B["Admin Periksa Kelengkapan"]
  B --> C{"Validasi Sekolah Selesai?"}
  C -->|Belum| D["Tunggu / Eskalasi"]
  C -->|Valid| E["Admin Final Review"]
  E --> F{"Keputusan"}
  F -->|Approve| G["Akun Aktif"]
  F -->|Revision| H["Minta Perbaikan"]
  F -->|Reject| I["Tolak dengan Alasan"]
```

## 4. Moderasi karya

1. Admin membuka antrean karya.
2. Memeriksa kelengkapan, konten, hak penggunaan aset, dan keselamatan.
3. Memastikan penilaian readiness tidak dipresentasikan secara menyesatkan.
4. Memilih Approve, Request Revision, atau Reject.
5. Sistem menyimpan alasan dan histori.
6. Jika disetujui, karya dipublikasikan.

## 5. Moderasi kebutuhan mitra

- Periksa status verifikasi mitra.
- Periksa relevansi dan kejelasan kebutuhan.
- Periksa potensi eksploitasi, pengumpulan data berlebihan, atau permintaan kontak pribadi.
- Periksa deskripsi biaya, durasi, dan ruang lingkup.
- Approve, revision, atau reject dengan alasan.

## 6. Sengketa dan laporan

- Catat laporan dan bukti.
- Batasi akses hanya kepada petugas berwenang.
- Jika ada risiko, tahan aktivitas atau akses yang terkait secara proporsional.
- Beri kesempatan pihak terkait menyampaikan klarifikasi.
- Dokumentasikan keputusan, alasan, dan tindakan pemulihan.
- Jangan menghapus bukti atau histori audit selama pemeriksaan.

## 7. Pengelolaan role

- Role diberikan berdasarkan tugas.
- Gunakan least privilege.
- Perubahan role harus diaudit.
- Admin tidak boleh menyetujui tindakannya sendiri untuk proses yang memerlukan separation of duties.
- Super Admin digunakan secara terbatas dan diaudit.
