import type { Category, CategoryId, PermissionScope, ReadinessLevel } from './types.ts';

export interface ReadinessDefinition {
  level: ReadinessLevel;
  code: string;
  shortTitle: string;
  description: string;
  expectedEvidence: string;
}

export const READINESS_RUBRIC_VERSION = 'KL-RL-DRAFT-0.1';

export const READINESS_DISCLAIMER =
  'Skala Readiness Level (RL1 sampai RL9) adalah alat evaluasi internal KaryaLab untuk membaca kematangan bukti karya siswa, bukan sertifikasi TRL resmi dan bukan jaminan kelayakan komersial.';

export const READINESS_LEVELS: ReadinessDefinition[] = [
  {
    level: 1,
    code: 'RL1',
    shortTitle: 'Ide & Masalah Teridentifikasi',
    description: 'Masalah nyata dan pihak terdampak sudah dirumuskan secara tertulis.',
    expectedEvidence: 'Ringkasan masalah, observasi awal, atau catatan wawancara singkat.',
  },
  {
    level: 2,
    code: 'RL2',
    shortTitle: 'Konsep Solusi & Kebutuhan Dirumuskan',
    description: 'Alur solusi, batasan, dan pilihan teknologi atau metode telah ditetapkan.',
    expectedEvidence: 'Dokumen konsep, diagram alur, atau rancangan antarmuka awal.',
  },
  {
    level: 3,
    code: 'RL3',
    shortTitle: 'Proof of Concept / Eksperimen Awal',
    description: 'Fungsi inti telah dicoba dalam eksperimen terbatas untuk membuktikan kelayakan.',
    expectedEvidence: 'Hasil uji eksperimen inti, tangkapan layar, atau sampel rancangan.',
  },
  {
    level: 4,
    code: 'RL4',
    shortTitle: 'Prototipe Awal Diuji Internal',
    description: 'Prototipe bekerja dari awal hingga akhir dan telah diuji oleh tim atau pembimbing.',
    expectedEvidence: 'Laporan uji internal, rekaman demo lokal, atau checklist fungsional.',
  },
  {
    level: 5,
    code: 'RL5',
    shortTitle: 'Validasi Pengguna Relevan',
    description: 'Karya telah dicoba oleh calon pengguna nyata di konteks masalah yang relevan.',
    expectedEvidence: 'Catatan umpan balik pengguna uji dan daftar perbaikan.',
  },
  {
    level: 6,
    code: 'RL6',
    shortTitle: 'Pematangan Fitur Utama',
    description: 'Fitur utama stabil, dokumentasi pemakaian jelas, dan kasus galat utama ditangani.',
    expectedEvidence: 'Panduan penggunaan, catatan revisi, dan hasil pengujian stabilitas.',
  },
  {
    level: 7,
    code: 'RL7',
    shortTitle: 'Uji Coba Konteks Operasional Nyata',
    description: 'Karya dijalankan pada alur kerja nyata mitra atau unit sekolah dalam periode uji.',
    expectedEvidence: 'Berita acara uji coba lapangan atau ringkasan evaluasi operasional.',
  },
  {
    level: 8,
    code: 'RL8',
    shortTitle: 'Pra-Deployment & Siap Implementasi',
    description: 'Seluruh kriteria implementasi, keamanan dasar, dan panduan pemeliharaan terpenuhi.',
    expectedEvidence: 'Checklist kesiapan implementasi, dokumen serah terima, dan mitigasi risiko.',
  },
  {
    level: 9,
    code: 'RL9',
    shortTitle: 'Operasional & Terbukti Digunakan',
    description: 'Karya digunakan secara rutin oleh pengguna sasaran dengan pemeliharaan berjalan.',
    expectedEvidence: 'Bukti pemakaian berkelanjutan dan evaluasi dampak dari pengguna.',
  },
];

export function getReadinessInfo(level: ReadinessLevel): ReadinessDefinition {
  return READINESS_LEVELS[level - 1];
}

export const CATEGORIES: Category[] = [
  {
    id: 'software',
    name: 'Software & Aplikasi',
    requiresRepository: false,
    curatorFocus: 'Pengujian fitur inti, penanganan error, keamanan dasar, dan kemudahan pakai.',
  },
  {
    id: 'ai_data',
    name: 'AI & Data',
    requiresRepository: false,
    curatorFocus: 'Kejelasan sumber data, metrik evaluasi, batasan akurasi, dan transparansi hasil.',
  },
  {
    id: 'cybersecurity',
    name: 'Cybersecurity',
    requiresRepository: false,
    curatorFocus: 'Cakupan pengujian etis, dokumentasi temuan, dan langkah mitigasi yang aman.',
  },
  {
    id: 'iot_engineering',
    name: 'IoT & Rekayasa',
    requiresRepository: false,
    curatorFocus: 'Bukti uji perangkat, keselamatan kelistrikan, dan keandalan pembacaan.',
  },
  {
    id: 'multimedia_design',
    name: 'Multimedia & Desain',
    requiresRepository: false,
    curatorFocus: 'Kesesuaian pesan, konsistensi visual, hak pakai aset, dan kesiapan format cetak/digital.',
  },
  {
    id: 'digital_business',
    name: 'Bisnis Digital & Kewirausahaan',
    requiresRepository: false,
    curatorFocus: 'Validasi kebutuhan pasar, perhitungan kelayakan sederhana, dan rencana eksekusi.',
  },
  {
    id: 'social_env',
    name: 'Sosial & Lingkungan',
    requiresRepository: false,
    curatorFocus: 'Keterlibatan pihak terdampak, kejelasan manfaat sosial, dan keberlanjutan kegiatan.',
  },
];

export function getCategoryById(id: CategoryId): Category {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}

export const PERMISSION_SCOPE_LABELS: Record<PermissionScope, { label: string; description: string }> = {
  demo_access: {
    label: 'Akses Demo Terbatas',
    description: 'Mencoba demo karya sesuai ruang lingkup yang disepakati tanpa menyalin aset.',
  },
  testing: {
    label: 'Izin Pengujian & Validasi',
    description: 'Menguji karya di lingkungan terbatas mitra untuk evaluasi kecocokan operasional.',
  },
  modification: {
    label: 'Izin Modifikasi Terbatas',
    description: 'Mengubah atau menyesuaikan komponen karya sesuai ketentuan versi persetujuan.',
  },
  source_code_access: {
    label: 'Akses Source Code / Dokumen Privat',
    description: 'Membuka kode sumber atau dokumen teknis tertutup hanya untuk pihak penerima izin.',
  },
  commercial_usage: {
    label: 'Penggunaan Komersial',
    description: 'Memanfaatkan karya untuk kegiatan komersial dengan ketentuan terpisah yang disepakati.',
  },
};
