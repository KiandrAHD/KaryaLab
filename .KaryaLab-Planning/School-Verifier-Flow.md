# School Verifier Flow — KaryaLab

## 1. Tujuan

School Verifier memvalidasi bahwa pendaftar benar merupakan siswa aktif/berhak menggunakan KaryaLab berdasarkan sumber dan prosedur resmi yang disetujui sekolah.

School Verifier tidak melakukan persetujuan akhir akun KaryaLab.

## 2. Alur validasi

```mermaid
flowchart TD
  A["Permintaan Validasi Masuk"] --> B["Verifier Membuka Queue Tugas"]
  B --> C["Periksa Data Minimum"]
  C --> D["Cocokkan dengan Sumber Sekolah yang Diizinkan"]
  D --> E{"Hasil"}
  E -->|Valid| F["Setujui Validasi Identitas"]
  E -->|Data kurang| G["Minta Revisi"]
  E -->|Tidak valid| H["Tolak dengan Alasan"]
  F --> I["Kirim Hasil ke KaryaLab Admin"]
  G --> J["Siswa Memperbaiki Data"]
  J --> B
```

## 3. Batas akses

Verifier hanya boleh melihat data yang diperlukan untuk memvalidasi:
- Nama dan informasi identitas minimum.
- Kelas/jurusan atau status sekolah jika diperlukan.
- Data pembanding yang disetujui sekolah.

Verifier tidak boleh melihat password, token autentikasi, data privat yang tidak relevan, atau dokumen kolaborasi siswa.

## 4. Ketentuan operasional

- Harus ada verifier utama dan cadangan.
- Setiap keputusan menyertakan waktu, aktor, hasil, dan alasan.
- Jika verifier memiliki konflik kepentingan, tugas dialihkan.
- Perubahan hasil verifikasi harus tercatat.
- Data identitas harus mempunyai kebijakan akses, retensi, dan penghapusan.
- SLA awal yang pernah diusulkan bukan SLA resmi; sekolah harus menyetujuinya.
