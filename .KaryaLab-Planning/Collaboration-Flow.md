# Collaboration Flow — KaryaLab

## 1. Jenis kolaborasi

1. Project Interest: mitra tertarik pada karya yang sudah ada.
2. Custom Project Request: mitra meminta solusi baru.
3. Testing & Validation: mitra ingin menguji karya dalam ruang lingkup tertentu.
4. Implementation & Adoption: mitra ingin menerapkan karya pada kegiatan nyata.

## 2. Lifecycle umum

```mermaid
flowchart TD
  A["Verified Partner"] --> B["Pilih Karya atau Buat Kebutuhan"]
  B --> C["Kirim Collaboration Request"]
  C --> D["Validasi dan Moderasi jika diperlukan"]
  D --> E["Pemilik Karya Menerima Notifikasi"]
  E --> F{"Keputusan"}
  F -->|Decline| G["Declined"]
  F -->|Clarification| H["Clarification"]
  H --> E
  F -->|Accept Discussion| I["Scope Discussion"]
  I --> J["Identifikasi Pihak dan Hak Terkait"]
  J --> K["Minta Consent yang Diperlukan"]
  K --> L{"Consent Lengkap?"}
  L -->|Tidak| M["Pending Consent"]
  M --> K
  L -->|Ya| N["Authorized"]
  N --> O["In Progress"]
  O --> P["Completed / On Hold / Disputed"]
```

## 3. Pemisahan persetujuan

**Operational approval** berarti pihak menerima kesempatan untuk berdiskusi atau melanjutkan perencanaan.

**Rights approval** berarti pemegang hak yang relevan memberikan izin tertentu atas karya.

Persetujuan operasional tidak otomatis memberi:
- Akses source code.
- Izin modifikasi.
- Izin distribusi.
- Izin penggunaan komersial.
- Pengalihan hak cipta.

## 4. Hak akses karya

- Public Showcase: informasi yang memang dipilih untuk publik.
- Demo Access: penggunaan demo sesuai ketentuan.
- Restricted Material: dokumen privat dengan akses terbatas.
- Source Code Access: akses khusus yang memerlukan izin eksplisit.

## 5. Consent record minimum

Setiap persetujuan harus mencatat:
- Collaboration ID.
- Project ID.
- Pemberi persetujuan.
- Peran/kewenangan pemberi persetujuan.
- Penerima izin.
- Objek dan jenis izin.
- Tujuan dan ruang lingkup.
- Durasi dan tanggal kedaluwarsa jika ada.
- Versi ketentuan yang disetujui.
- Waktu dan metode persetujuan.
- Status pencabutan/perubahan jika berlaku.

Perubahan substansial pada ruang lingkup harus menghasilkan versi baru dan meminta persetujuan ulang dari pihak terdampak.

## 6. Perlindungan siswa

- Kontak pribadi tidak dibagikan otomatis.
- Siswa boleh menolak.
- Siswa di bawah umur mengikuti kebijakan sekolah dan persetujuan wali jika diperlukan.
- Komunikasi dan pertemuan eksternal harus mengikuti kebijakan perlindungan siswa.
- Mitra wajib transparan mengenai biaya, durasi, hasil yang diharapkan, akses data, dan penggunaan komersial.
- Tersedia fitur laporan dan eskalasi.

## 7. Status

Draft, Submitted, Under Review, Pending Response, Clarification, Accepted, Pending Consent, Authorized, In Progress, On Hold, Completed, Declined, Cancelled, Disputed.

Jangan menyamakan Accepted dengan Authorized.
