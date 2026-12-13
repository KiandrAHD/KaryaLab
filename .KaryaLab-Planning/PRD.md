# Product Requirements Document (PRD) — KaryaLab

**ID Dokumen:** KL-PRD-001  
**Versi:** 0.1 — Draft berdasarkan Product Discovery v1.7  
**Status:** Draft pra-validasi  
**Pemilik Produk:** Perlu ditetapkan  
**Organisasi sasaran:** SMK Telkom Purwokerto

## 1. Ringkasan produk

KaryaLab adalah platform **Student Innovation Showcase & Industry Collaboration** yang memungkinkan siswa mempublikasikan karya inovasi, menunjukkan tingkat kesiapan karya (*Readiness Level*), ditemukan oleh publik, serta dicocokkan dengan kebutuhan nyata dari UMKM dan industri.

KaryaLab bukan sekadar galeri portofolio. Platform harus mendukung siklus dari publikasi karya, penilaian kesiapan, pencarian kecocokan, hingga permintaan dan pengelolaan kolaborasi secara aman dan terdokumentasi.

## 2. Masalah yang ingin diselesaikan

Hipotesis masalah yang perlu divalidasi:
1. Karya dan inovasi siswa tersebar di media sosial, repositori, atau penyimpanan pribadi sehingga sulit ditemukan.
2. Mitra eksternal kesulitan mengetahui karya siswa yang relevan dengan kebutuhan mereka.
3. Tingkat kematangan karya sering tidak dijelaskan dengan indikator dan bukti yang konsisten.
4. Peluang kerja sama tidak memiliki alur permintaan, persetujuan, dan pencatatan yang terstruktur.
5. Kontribusi anggota tim dan informasi kepemilikan karya dapat menjadi tidak jelas.

Masalah di atas merupakan hipotesis Product Discovery, bukan hasil riset lapangan yang sudah terbukti.

## 3. Visi dan proposisi nilai

**Visi:** Membantu inovasi siswa dikenal, dinilai secara transparan, dan terhubung dengan kebutuhan dunia nyata.

**Nilai utama:**
- Discoverability: karya mudah ditemukan.
- Credibility: tingkat kesiapan dan bukti karya dapat ditinjau.
- Connectivity: karya dapat dipertemukan dengan kebutuhan mitra.
- Safety: siswa, karya, dan data terlindungi.
- Collaboration: kerja sama dapat dimulai dan dikelola dengan alur yang jelas.

## 4. Sasaran dan indikator keberhasilan

### Sasaran produk
- Menyediakan katalog karya publik yang terkurasi.
- Memungkinkan siswa mengelola karya individu maupun tim.
- Menyediakan penilaian Readiness Level yang transparan.
- Memungkinkan mitra terverifikasi mempublikasikan kebutuhan.
- Merekomendasikan karya yang relevan dengan kebutuhan mitra.
- Menyediakan workflow kolaborasi yang memerlukan persetujuan sesuai kewenangan.
- Menyediakan audit trail untuk tindakan penting.

### Metrik awal
Target angka ditetapkan setelah baseline dan pilot tersedia. Metrik yang perlu diukur:
- Jumlah siswa terdaftar dan terverifikasi.
- Jumlah karya yang dikirim, disetujui, dan dipublikasikan.
- Persentase karya dengan bukti readiness memadai.
- Jumlah mitra terverifikasi dan kebutuhan yang disetujui.
- Jumlah rekomendasi match yang dibuka atau ditindaklanjuti.
- Jumlah permintaan kolaborasi, tingkat respons, dan penyelesaian.
- Waktu rata-rata verifikasi dan moderasi.
- Jumlah laporan penyalahgunaan dan waktu penyelesaiannya.

## 5. Pengguna dan peran

| Peran | Kebutuhan utama |
|---|---|
| Pengunjung | Menjelajahi karya dan kebutuhan publik. |
| Siswa | Mendaftar, mengelola profil, karya, tim, dan permintaan kolaborasi. |
| Anggota tim | Mengelola kontribusi dan persetujuan yang relevan. |
| Ketua tim | Mengelola anggota dan operasional tim/proyek. |
| Mitra | Memverifikasi organisasi, mempublikasikan kebutuhan, menemukan karya, dan mengajukan kolaborasi. |
| School Verifier | Memvalidasi identitas/status siswa sesuai kewenangan sekolah. |
| Readiness Curator | Meninjau bukti dan menetapkan Readiness Level terverifikasi. |
| Platform Admin | Mengelola pengguna, moderasi, konfigurasi, dan eskalasi. |
| Partner Verifier | Memeriksa organisasi dan perwakilan mitra. |
| Super Admin | Mengelola role, konfigurasi kritis, dan akses administrator. |

Satu orang dapat memiliki lebih dari satu peran jika diizinkan kebijakan. Hak akses harus tetap dipisahkan berdasarkan tugas dan prinsip least privilege.

## 6. Ruang lingkup produk

### 6.1 Modul utama
1. Public Discovery & Showcase.
2. Student Account & Verification.
3. Project and Team Management.
4. Readiness Assessment.
5. Partner Management.
6. Industry Matchmaker.
7. Collaboration Management.
8. Moderation and Governance.
9. Notification.
10. Analytics and Audit.

### 6.2 Jenis karya
Karya lintas disiplin, tidak dibatasi jurusan. Contoh kategori:
- Software dan aplikasi.
- AI dan data.
- Cybersecurity.
- IoT dan rekayasa.
- Multimedia, desain, dan konten digital.
- Bisnis digital dan kewirausahaan.
- Sosial dan lingkungan.
- Kategori inovasi lainnya.

Kategori harus dapat dikelola admin dan tidak boleh dikunci secara kaku berdasarkan jurusan.

## 7. Kebutuhan fungsional tingkat produk

### Public Showcase
- Pengunjung dapat melihat karya yang telah dipublikasikan.
- Pengunjung dapat mencari dan memfilter karya berdasarkan kategori, tag, jurusan, tahun, dan Readiness Level.
- Pengunjung dapat melihat profil publik mitra terverifikasi dan kebutuhan yang telah disetujui.
- Informasi pribadi siswa tidak boleh ditampilkan tanpa dasar dan persetujuan yang sesuai.

### Akun siswa
- Siswa dapat melakukan registrasi mandiri.
- Email harus diverifikasi.
- Identitas/status siswa divalidasi oleh pihak sekolah yang berwenang.
- Admin KaryaLab melakukan persetujuan akhir setelah validasi sekolah berhasil.
- Sebelum disetujui, siswa hanya dapat mengakses fitur terbatas dan tidak dapat menerbitkan karya.
- Siswa dapat mengelola profil publik dengan kontrol atas data yang ditampilkan.

### Karya dan tim
- Siswa dapat membuat karya individu atau karya tim.
- Sistem mendukung permanent team dan flexible project team.
- Anggota dapat bergabung melalui undangan yang harus diterima secara eksplisit.
- Keanggotaan tim tidak otomatis berarti kontribusi pada seluruh proyek tim.
- Project Owner, Project Leader, Team Leader, dan Contributors adalah konsep yang berbeda.
- Karya harus melewati moderasi sebelum publikasi.
- Perubahan substansial pada karya yang telah dipublikasikan dapat memicu review ulang.

### Readiness Level
- Siswa mengajukan self-assessment dan bukti.
- Kurator meninjau bukti dan menetapkan level terverifikasi.
- Sistem menampilkan hasil self-assessed dan verified secara terpisah.
- Riwayat penilaian dan umpan balik disimpan.
- Rubrik, bobot, ambang, dan bukti wajib harus diselesaikan sebelum peluncuran.

### Mitra dan kebutuhan
- Mitra mendaftar mandiri dan memverifikasi email.
- Organisasi dan perwakilan diperiksa oleh Partner Verifier.
- Hanya mitra yang memenuhi status verifikasi yang dapat mempublikasikan kebutuhan dan mengirim permintaan kolaborasi.
- Kebutuhan harus menjelaskan masalah, konteks, dampak, kemampuan yang dibutuhkan, target pengguna, prioritas, batasan, dan perkiraan waktu.
- Kebutuhan melewati moderasi sebelum dipublikasikan.

### Matchmaker
- Sistem mencocokkan kebutuhan mitra dengan karya yang telah dipublikasikan.
- Versi awal menggunakan weighted rule-based matching.
- Hasil rekomendasi harus menyertakan alasan kecocokan.
- Match score bukan penilaian kualitas, jaminan keberhasilan, atau jaminan kesiapan komersial.
- Bobot awal yang masih berupa hipotesis: problem fit 35%, feature fit 25%, technology fit 15%, readiness 15%, target-user fit 10%. Bobot harus diuji dan disetujui sebelum dipakai.

### Kolaborasi
- Mendukung Project Interest, Custom Project Request, Testing & Validation, dan Implementation & Adoption.
- Pemilik karya dapat menerima, menolak, atau meminta klarifikasi.
- Penerimaan ajakan berdiskusi tidak sama dengan izin penggunaan karya.
- Persetujuan operasional dan persetujuan hak penggunaan dipisahkan.
- Izin testing, modification, source-code access, dan commercial usage dicatat secara eksplisit.
- Sistem mencatat status, pihak, ruang lingkup, versi ketentuan, tanggal, dan histori.

## 8. Readiness Level — rancangan awal

KaryaLab mengadaptasi skala sembilan tingkat sebagai alat internal, bukan sertifikasi TRL resmi:
1. RL1 — Ide dan masalah teridentifikasi.
2. RL2 — Konsep solusi dan kebutuhan teknologi dirumuskan.
3. RL3 — Proof of Concept atau eksperimen awal.
4. RL4 — Prototipe awal diuji secara internal.
5. RL5 — Validasi dengan pengguna/lingkungan relevan.
6. RL6 — Pengembangan dan pematangan fitur utama.
7. RL7 — Uji coba dalam konteks operasional nyata.
8. RL8 — Pra-deployment dan pemenuhan kriteria implementasi.
9. RL9 — Operasional dan terbukti digunakan.

Rancangan yang disarankan adalah hybrid: indikator universal ditambah indikator khusus kategori. Pilihan hybrid merupakan rekomendasi perencanaan; rubrik final belum dikunci.

## 9. Hak kekayaan intelektual dan perlindungan siswa

- Hak atas karya secara default tetap pada pencipta atau pemegang hak yang sah.
- Publikasi di KaryaLab tidak memindahkan hak cipta.
- Publikasi tidak otomatis memberi mitra hak komersial, modifikasi, distribusi, atau akses source code.
- Informasi kepemilikan dan kontribusi harus dinyatakan.
- Aset pihak ketiga, library, dataset, dan lisensi eksternal harus dicatat.
- Akses source code dan dokumen privat memerlukan izin tersendiri.
- Kontak pribadi siswa tidak dibagikan otomatis.
- Kolaborasi siswa di bawah umur harus mengikuti kebijakan sekolah, persetujuan wali jika diwajibkan, dan ketentuan perlindungan anak yang berlaku.
- KaryaLab bukan pengganti nasihat hukum atau perjanjian lisensi yang sah.

## 10. Status utama

Status harus dipisah per domain. Jangan menggunakan satu kolom status generik untuk semua proses.

Contoh:
- Email: Unverified, Verified.
- Akun: Pending, Active, Suspended, Deactivated.
- Verifikasi siswa: Awaiting School Validation, Revision Required, School Rejected, Awaiting Final Approval, Approved, Rejected.
- Karya: Draft, Pending Review, Published, Revision Required, Rejected, Unpublished.
- Mitra: Draft, Pending Review, Under Verification, Revision Required, Verified, Rejected, Suspended.
- Kolaborasi: Draft, Submitted, Under Review, Pending Response, Clarification, Accepted, Pending Consent, Authorized, In Progress, On Hold, Completed, Declined, Cancelled, Disputed.

## 11. Non-functional requirements

- Security: autentikasi aman, otorisasi server-side, proteksi CSRF, validasi input, rate limiting, dan pengelolaan secret.
- Privacy: minimisasi data, pembatasan akses, retensi, penghapusan, dan transparansi penggunaan data.
- Auditability: aksi sensitif tercatat dengan aktor, waktu, objek, tindakan, hasil, dan alasan.
- Reliability: transaksi penting konsisten dan kegagalan tidak menghasilkan status setengah jadi.
- Performance: halaman publik dan pencarian harus dioptimalkan; target numerik ditentukan melalui pengujian.
- Accessibility: antarmuka responsif, navigasi keyboard, label form, kontras, dan pesan error yang jelas.
- Maintainability: modul terpisah, standar kode, automated tests, dokumentasi, dan migration terkontrol.
- Scalability: arsitektur awal sederhana tetapi memungkinkan pemisahan komponen saat kebutuhan meningkat.

## 12. Di luar ruang lingkup MVP

- Payment gateway dan escrow.
- Marketplace transaksi komersial penuh.
- Kontrak elektronik tersertifikasi.
- Chat real-time kompleks.
- AI semantic matching sebagai mesin utama.
- Aplikasi mobile native.
- Integrasi otomatis ke seluruh sistem akademik sekolah.
- Sertifikasi resmi tingkat kesiapan teknologi.

## 13. Risiko dan ketergantungan

- Kebijakan resmi sekolah untuk validasi siswa dan keterlibatan guru.
- Ketersediaan verifikator utama dan cadangan.
- Kesepakatan tata kelola data siswa.
- Kesiapan mitra dan kualitas kebutuhan yang diajukan.
- Kejelasan kontribusi dan hak karya tim.
- Kapasitas kurator untuk menilai karya lintas kategori.
- Keamanan interaksi antara siswa dan pihak eksternal.

## 14. Keputusan yang masih harus dikonfirmasi

1. Apakah sekolah menyetujui KaryaLab sebagai platform resmi atau pilot independen?
2. Siapa pejabat/guru yang berwenang menjadi School Verifier?
3. Bagaimana daftar identitas siswa diverifikasi secara aman?
4. Apakah guru/mentor memiliki peran mentor terpisah dari School Verifier dan Curator?
5. Rubrik Readiness Level, indikator per kategori, bobot, dan mekanisme banding.
6. Bobot dan ambang matchmaker.
7. Kebijakan siswa di bawah umur, komunikasi mitra, dan persetujuan wali.
8. Kebijakan retensi data, penghapusan akun, dan penanganan insiden.
9. Mekanisme sengketa kepemilikan karya.
10. Target SLA verifikasi dan moderasi.

## 15. Kriteria penerimaan produk tingkat tinggi

Produk dapat masuk pilot ketika:
- Semua role dan permission kritis diuji.
- Registrasi dan verifikasi siswa berjalan dengan persetujuan sekolah.
- Mitra tidak dapat mengakses fitur terlarang sebelum diverifikasi.
- Karya tidak tampil publik sebelum disetujui.
- Self-assessed dan verified readiness tampil terpisah.
- Hasil match dapat dijelaskan.
- Permintaan kolaborasi tidak otomatis memberikan hak penggunaan.
- Data privat siswa dan dokumen terbatas tidak dapat diakses publik.
- Audit trail untuk perubahan sensitif tersedia.
- Backup, restore, logging, monitoring, dan prosedur insiden diuji.
