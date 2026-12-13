# User Flow Umum — KaryaLab

## 1. Pengunjung publik

```mermaid
flowchart TD
  A["Buka KaryaLab"] --> B["Beranda"]
  B --> C{"Tujuan"}
  C -->|Jelajahi karya| D["Katalog Karya"]
  C -->|Cari kebutuhan| E["Kebutuhan Mitra"]
  C -->|Lihat mitra| F["Direktori Mitra"]
  C -->|Gabung| G["Pilih Siswa / Mitra"]
  D --> H["Filter / Cari"]
  H --> I["Detail Karya"]
  E --> J["Detail Kebutuhan"]
  F --> K["Profil Mitra"]
  G --> L["Form Registrasi"]
```

## 2. Pengguna terautentikasi

1. Pengguna membuka halaman login.
2. Sistem memverifikasi kredensial.
3. Sistem memuat role dan status akun.
4. Sistem mengarahkan pengguna ke dashboard sesuai role.
5. Setiap aksi memeriksa permission dan status resource di server.

## 3. Navigasi publik yang disarankan

- Beranda.
- Jelajahi Karya.
- Kebutuhan Mitra.
- Mitra.
- Tentang KaryaLab.
- Masuk.
- Daftar sebagai Siswa.
- Daftar sebagai Mitra.

## 4. Prinsip UX

- Status proses harus mudah dipahami.
- Tampilkan alasan ketika tindakan ditolak atau membutuhkan revisi.
- Jangan tampilkan informasi pribadi siswa pada halaman publik.
- Form panjang dibagi menjadi tahapan yang masuk akal.
- Simpan draft untuk proses yang membutuhkan banyak informasi.
- Berikan konfirmasi sebelum aksi yang berdampak besar.
- Aksesibilitas keyboard, label, fokus, dan pesan validasi harus diperhatikan.
