# KaryaLab — Dokumen Perencanaan Produk dan Teknis

**Nama paket:** `KaryaLab-Planning.zip`  
**Bahasa:** Indonesia  
**Status:** Dokumen perencanaan pra-development  
**Baseline Product Discovery:** KL-PD-001, versi kerja 1.7  
**Target awal:** SMK Telkom Purwokerto  
**Platform awal:** Responsive web application

## Tujuan paket

Paket ini menjadi sumber arahan utama bagi pemilik produk, analis, desainer, developer, QA, dan AI agents yang membantu pengembangan KaryaLab. Dokumen ini bukan bukti bahwa seluruh keputusan telah divalidasi oleh sekolah atau calon mitra. Hal-hal yang belum diputuskan ditandai sebagai **Perlu Konfirmasi** atau **Asumsi Perencanaan**.

## Daftar dokumen

| File | Isi |
|---|---|
| `PRD.md` | Visi, tujuan, pengguna, ruang lingkup, kebutuhan produk, dan kriteria keberhasilan. |
| `TechStack.md` | Rekomendasi Laravel PHP + MySQL beserta alasan dan batasan teknis. |
| `System-Arsitektur.md` | Arsitektur logis, komponen, batas kepercayaan, integrasi, dan deployment konseptual. |
| `User-Flow.md` | Alur pengguna umum dan pengunjung publik. |
| `Student-Flow.md` | Registrasi, verifikasi, karya, tim, readiness, dan kolaborasi siswa. |
| `Partner-Flow.md` | Registrasi, verifikasi organisasi, kebutuhan mitra, dan kolaborasi. |
| `School-Verifier-Flow.md` | Validasi identitas siswa oleh pihak sekolah. |
| `Curator-Flow.md` | Penilaian dan validasi Readiness Level. |
| `Admin-Flow.md` | Operasional admin platform, moderasi, verifikasi, dan eskalasi. |
| `Collaboration-Flow.md` | Project interest, custom request, testing, implementation, consent, dan IP. |
| `ERD.md` | Model data konseptual dan relasi utama. |
| `Database.md` | Pedoman skema, integritas, indeks, audit, privasi, dan migrasi. |
| `Planning.md` | Tahapan discovery lanjutan, MVP, milestone, risiko, dan checklist kesiapan. |
| `Agents.md` | Aturan kerja AI agents, batasan, proses perubahan, dan definisi selesai. |

## Cara membaca dokumen

1. Mulai dari `PRD.md` untuk memahami produk.
2. Baca seluruh flow sesuai peran.
3. Baca `ERD.md` dan `Database.md` sebelum membuat migration.
4. Baca `TechStack.md` dan `System-Arsitektur.md` sebelum implementasi teknis.
5. AI agents wajib mengikuti `Agents.md` dan tidak boleh menganggap asumsi sebagai keputusan final.

## Status keputusan penting

- KaryaLab adalah platform etalase inovasi siswa dan penghubung kebutuhan industri/UMKM.
- Semua jurusan di SMK Telkom Purwokerto dapat berpartisipasi.
- Karya dapat dimiliki individu atau tim.
- Tim mendukung permanent team dan flexible project team.
- Publikasi karya memerlukan persetujuan admin.
- Registrasi siswa: self-registration, email verification, validasi sekolah, lalu persetujuan akhir admin platform.
- Registrasi mitra: self-registration dan verifikasi organisasi oleh KaryaLab.
- Readiness Level dirancang hybrid: penilaian mandiri siswa dan validasi kurator. Rubrik final masih perlu ditetapkan.
- Matchmaker awal direkomendasikan berbasis aturan berbobot, bukan AI generatif.
- Kolaborasi mencakup project interest, custom project request, testing & validation, serta implementation & adoption.
- Hak karya secara default tetap pada pencipta/pemegang hak yang sah. Publikasi tidak otomatis memberikan lisensi kepada KaryaLab atau mitra.
- Stack yang diminta untuk perencanaan: Laravel PHP + MySQL. Versi dan detail deployment harus dikunci pada tahap technical design.

## Peringatan

Dokumen ini merupakan rancangan produk dan teknis. Sebelum digunakan untuk produksi, lakukan validasi bersama pihak sekolah, perwakilan siswa, guru, UMKM/industri, serta pihak yang memahami perlindungan data, keamanan, dan aspek hukum kekayaan intelektual.
