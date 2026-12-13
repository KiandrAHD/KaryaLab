# Readiness Curator Flow — KaryaLab

## 1. Tujuan

Curator menilai bukti dan tingkat kesiapan karya berdasarkan rubrik KaryaLab. Curator tidak mengubah penilaian hanya berdasarkan preferensi pribadi.

## 2. Alur

```mermaid
flowchart TD
  A["Siswa Mengirim Self-Assessment"] --> B["Curator Mendapat Tugas Review"]
  B --> C["Periksa Kategori dan Bukti"]
  C --> D["Nilai Indikator Universal"]
  D --> E["Nilai Indikator Khusus Kategori"]
  E --> F{"Bukti Memadai?"}
  F -->|Belum| G["Minta Bukti / Revisi"]
  G --> A
  F -->|Ya| H["Tetapkan Verified Readiness"]
  H --> I["Catat Alasan dan Feedback"]
  I --> J["Publikasikan Hasil Penilaian"]
```

## 3. Prinsip penilaian

- Tampilkan self-assessed RL dan verified RL secara terpisah.
- Setiap keputusan harus memiliki alasan dan bukti pendukung.
- Kriteria universal dapat mencakup kejelasan masalah, kematangan konsep, kualitas solusi, dokumentasi, dan validasi pengguna.
- Kriteria khusus kategori disesuaikan dengan jenis karya.
- Karya desain tidak wajib memiliki repository kode.
- Karya IoT dapat membutuhkan bukti uji perangkat dan reliabilitas.
- Karya software dapat membutuhkan pengujian fitur, keamanan dasar, dan usability.
- Karya bisnis dapat membutuhkan validasi pasar dan kelayakan.
- Curator harus menghindari konflik kepentingan.
- Sediakan mekanisme reassessment dan banding.

## 4. Hal yang belum boleh diasumsikan

Rubrik sembilan tingkat, bobot indikator, nilai minimum, bukti wajib per level, SLA review, dan komposisi kurator belum final. Jangan membuat scoring produksi sebelum rubrik disetujui.
