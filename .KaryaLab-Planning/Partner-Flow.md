# Partner Flow — KaryaLab

## 1. Registrasi mitra

```mermaid
flowchart TD
  A["Daftar Mitra"] --> B["Verifikasi Email"]
  B --> C["Isi Profil Organisasi"]
  C --> D["Ajukan Verifikasi"]
  D --> E["Partner Verifier Review"]
  E --> F{"Keputusan"}
  F -->|Verified| G["Mitra Terverifikasi"]
  F -->|Revision| H["Perbaiki Profil"]
  H --> E
  F -->|Rejected| I["Mitra Ditolak"]
  G --> J["Buat Kebutuhan / Temukan Karya"]
```

## 2. Status verifikasi

Pisahkan status akun dan status organisasi:
- Akun: Active, Suspended, Deactivated.
- Organisasi: Draft, Pending Review, Under Verification, Revision Required, Verified, Rejected, Suspended.

Status Verified harus menjelaskan apa yang telah diperiksa. Verifikasi dasar bukan jaminan menyeluruh atas seluruh aspek legal organisasi.

Untuk UMKM kecil, bukti verifikasi harus proporsional dan tidak memaksakan dokumen yang tidak relevan.

## 3. Membuat kebutuhan

Field yang disarankan:
- Judul kebutuhan.
- Permasalahan yang dihadapi.
- Kondisi saat ini.
- Dampak masalah.
- Hasil yang diharapkan.
- Kemampuan/fitur yang diperlukan.
- Kategori solusi.
- Target pengguna.
- Prioritas dan estimasi waktu.
- Batasan dan preferensi teknologi (opsional).
- Kesiapan untuk kolaborasi.
- Dokumen pendukung.

Arahkan mitra menjelaskan masalah, bukan hanya menentukan teknologi. Contoh: “membutuhkan sistem pengelolaan stok” lebih berguna daripada memaksa “harus dibuat dengan framework tertentu”.

Kebutuhan melewati moderasi sebelum tampil publik.

## 4. Menemukan karya

1. Mitra membuka katalog karya atau rekomendasi match.
2. Sistem menampilkan karya publik yang relevan.
3. Sistem menjelaskan alasan rekomendasi.
4. Mitra membuka detail karya.
5. Mitra mengirim jenis permintaan yang sesuai.
6. Mitra memantau status dan memberikan klarifikasi.

## 5. Batasan mitra

- Tidak boleh meminta kontak pribadi siswa melalui platform.
- Tidak boleh menganggap karya publik berarti bebas digunakan.
- Tidak boleh mengakses source code atau dokumen privat tanpa izin.
- Tidak boleh mengirim permintaan yang menyesatkan, diskriminatif, eksploitatif, atau tidak aman.
- Mitra harus menjelaskan ruang lingkup, durasi, dan kemungkinan biaya/penggunaan komersial.
