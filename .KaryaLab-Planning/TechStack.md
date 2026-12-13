# Rekomendasi Tech Stack — Laravel PHP + MySQL

**Status:** Rekomendasi awal sesuai arahan pemilik produk  
**Catatan:** Versi final harus dikunci setelah pemeriksaan kompatibilitas, hosting, dan kebutuhan tim.

## 1. Keputusan arah teknologi

Stack yang direncanakan:
- Backend: Laravel (PHP).
- Database: MySQL.
- Frontend: Laravel Blade dengan komponen interaktif seperlunya; opsi Inertia.js dapat dievaluasi jika kebutuhan UI lebih kompleks.
- Styling: Tailwind CSS atau sistem CSS yang disepakati.
- Authentication: Laravel authentication stack yang aktif dipelihara.
- Authorization: Laravel Policies/Gates dan role-permission package yang dipilih setelah evaluasi.
- Queue: Laravel Queue dengan database driver untuk MVP; Redis dapat ditambahkan jika beban dan kebutuhan worker meningkat.
- Cache: file/database untuk tahap awal; Redis jika dibutuhkan.
- File storage: private local storage untuk development; object storage kompatibel S3 untuk produksi bila diperlukan.
- Testing: PHPUnit atau Pest, ditambah browser/end-to-end testing.
- Version control: Git.
- CI: pipeline untuk lint, test, static analysis, dan build asset.
- Deployment: Linux server, Nginx, PHP-FPM, MySQL, TLS, backup, dan monitoring.

## 2. Mengapa Laravel + MySQL

Laravel menyediakan:
- Routing, middleware, validation, ORM, migration, queue, mail, notification, dan testing dalam satu ekosistem.
- Pola MVC yang relatif mudah dipahami dan dirawat.
- Authorization melalui Policies dan Gates.
- Ekosistem matang untuk aplikasi administrasi dan workflow.
- Kemudahan membuat aplikasi server-rendered yang sesuai untuk platform internal dan publik.

MySQL menyediakan:
- Relational database yang matang.
- Transaksi, foreign key, index, dan constraint.
- Dukungan luas pada hosting dan tooling.
- Cocok untuk data pengguna, karya, tim, verifikasi, kebutuhan mitra, dan workflow kolaborasi.

## 3. Pilihan frontend

### Rekomendasi awal: Laravel + Blade

Pilih Blade jika:
- Tim ingin menjaga kompleksitas awal tetap rendah.
- Sebagian besar layar berbentuk katalog, dashboard, form, dan tabel.
- SEO halaman publik penting.
- Interaksi real-time bukan kebutuhan inti MVP.

Pertimbangkan Inertia.js jika:
- Dashboard membutuhkan interaksi UI yang lebih kaya.
- Tim memiliki pengalaman frontend modern.
- Kompleksitas state dan komponen mulai sulit ditangani dengan Blade biasa.

Jangan memisahkan frontend dan backend menjadi dua aplikasi berbeda hanya karena tren. Pisahkan jika kebutuhan produk, tim, atau integrasi memang membenarkannya.

## 4. Komponen aplikasi yang disarankan

| Komponen | Pilihan awal |
|---|---|
| Web application | Laravel |
| UI rendering | Blade |
| CSS | Tailwind CSS |
| Relational database | MySQL |
| Queue | Database queue |
| Cache | Laravel cache; Redis opsional |
| Search | MySQL full-text untuk awal; search engine khusus jika skala menuntut |
| File | Private storage / object storage |
| Email | SMTP provider yang dikelola |
| Monitoring | Error tracking dan log terpusat |
| Testing | Pest atau PHPUnit |
| CI | GitHub Actions atau CI setara |

## 5. Prinsip implementasi

- Gunakan versi Laravel dan PHP yang masih mendapat dukungan keamanan pada saat proyek dimulai.
- Jangan menetapkan nomor versi berdasarkan dokumen ini tanpa memeriksa compatibility matrix resmi.
- Gunakan migration untuk seluruh perubahan skema.
- Jangan mengubah database produksi secara manual.
- Gunakan Form Request untuk validasi input yang kompleks.
- Gunakan Policies/Gates untuk otorisasi setiap resource.
- Jangan mengandalkan penyembunyian tombol sebagai mekanisme keamanan.
- Gunakan service/action layer untuk proses bisnis lintas modul.
- Gunakan database transaction untuk operasi yang mengubah beberapa entitas sekaligus.
- Gunakan queue untuk email, notifikasi, pemrosesan file, dan pekerjaan lambat.
- File sensitif harus berada di private storage dan disajikan melalui endpoint yang memeriksa authorization.
- Simpan secret di environment/secret manager, bukan repository.

## 6. Struktur direktori konseptual

```text
app/
  Actions/
  DTOs/
  Enums/
  Events/
  Exceptions/
  Http/
    Controllers/
    Middleware/
    Requests/
    Resources/
  Jobs/
  Mail/
  Models/
  Notifications/
  Policies/
  Services/
  Support/
database/
  factories/
  migrations/
  seeders/
resources/
  css/
  js/
  views/
routes/
  web.php
  console.php
tests/
  Feature/
  Unit/
```

Struktur ini merupakan rekomendasi, bukan kewajiban mutlak. Hindari membuat abstraksi yang tidak dibutuhkan.

## 7. Paket pihak ketiga

Sebelum menambahkan package:
1. Pastikan package aktif dipelihara.
2. Periksa lisensi.
3. Periksa kompatibilitas Laravel/PHP.
4. Periksa advisories keamanan.
5. Pastikan package benar-benar mengurangi kompleksitas.

Jangan memasang banyak package untuk kebutuhan yang dapat ditangani fitur inti Laravel.

## 8. Deployment dan operasional

Minimum produksi:
- Linux server yang didukung.
- Nginx dan PHP-FPM.
- MySQL dengan user database berhak minimum.
- HTTPS/TLS.
- Environment variables terpisah per environment.
- Backup database terjadwal dan uji restore.
- Storage privat untuk dokumen.
- Queue worker dan scheduler bila digunakan.
- Log terpusat, error monitoring, uptime monitoring.
- Patch keamanan OS, PHP, Laravel, dan dependency.
- Prosedur rollback rilis.

## 9. Hal yang belum dikunci

- Versi Laravel/PHP/MySQL.
- Blade murni atau Inertia.
- Provider email.
- Provider object storage.
- Redis atau database queue.
- Search engine lanjutan.
- Hosting, kapasitas server, domain, dan strategi deployment.
- Package role-permission dan media management.

Keputusan tersebut harus didasarkan pada kebutuhan, kemampuan tim, anggaran, dan kondisi hosting aktual.
