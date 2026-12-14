import React, { useMemo, useRef, useState } from 'react';
import { useKaryaLab } from '../store/KaryaLabContext';
import { CATEGORIES, getCategoryById } from '../domain/readiness';
import { useMatchmakerRanks } from '../hooks/useMatchmakerRanks';
import { KaryaLabMark } from '../components/Navbar';
import { FolioShowcaseTabs } from '../components/FolioShowcaseTabs';
import { CheckIcon, SearchIcon, ShieldCheckIcon } from '../components/Icons';
import type { CategoryId, MatchResult } from '../domain/types';

type FaqCategoryId = 'umum' | 'readiness' | 'privasi';

interface FaqItem {
  id: string;
  category: FaqCategoryId;
  question: string;
  answer: string;
}

const FAQ_CATEGORIES: { id: FaqCategoryId; label: string }[] = [
  { id: 'umum', label: 'Umum & SDG 9' },
  { id: 'readiness', label: 'Readiness & Matchmaker' },
  { id: 'privasi', label: 'Privasi & Hak Karya' },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'umum',
    question: 'Apa itu KaryaLab dan mengapa relevan dengan SDG 9?',
    answer:
      'KaryaLab adalah platform etalase inovasi siswa SMK Telkom Purwokerto yang menghubungkan karya terverifikasi lintas jurusan dengan kebutuhan nyata UMKM dan industri lokal Banyumas. Platform ini mendukung SDG 9 (Industry, Innovation, and Infrastructure) dengan mengubah tugas akhir dan prototipe pelajar menjadi katalog solusi yang terukur dan siap ditindaklanjuti.',
  },
  {
    id: 'faq-2',
    category: 'umum',
    question: 'Apakah jurusan non-coding seperti Desain atau Bisnis Digital bisa ikut?',
    answer:
      'Bisa. KaryaLab menyediakan 7 kategori lintas bidang (Software & Aplikasi, AI & Data, Cybersecurity, IoT & Rekayasa, Multimedia & Desain, Bisnis Digital, serta Sosial & Lingkungan). Karya non-coding tidak diwajibkan memiliki repository kode dan dinilai memakai bukti yang relevan seperti template cetak 300 DPI atau simulasi kelayakan usaha.',
  },
  {
    id: 'faq-3',
    category: 'umum',
    question: 'Bagaimana penyimpanan data di versi produksi KaryaLab?',
    answer:
      'Sesuai dokumen perencanaan Database.md dan ERD.md (KL-PD-001), versi produksi menyimpan seluruh entitas pada database relasional MySQL 9 dengan penamaan tabel plural snake_case (student_profiles, partner_organizations, projects, partner_needs, collaboration_requests, dan audit_logs).',
  },
  {
    id: 'faq-4',
    category: 'readiness',
    question: 'Apakah Readiness Level RL1 sampai RL9 sama dengan sertifikasi TRL resmi?',
    answer:
      'Bukan. Skala RL1 sampai RL9 di KaryaLab adalah rubrik evaluasi internal (KL-RL-DRAFT-0.1) untuk membantu mitra membaca tingkat bukti karya siswa secara jujur. Sistem selalu menampilkan Self-Assessed RL siswa terpisah dari Verified RL yang ditetapkan Kurator beserta catatan tertulisnya.',
  },
  {
    id: 'faq-5',
    category: 'readiness',
    question: 'Bagaimana cara kerja Matchmaker berbasis aturan di KaryaLab?',
    answer:
      'Matchmaker menghitung kecocokan kebutuhan mitra dan karya terpublikasi memakai lima bobot hipotesis yang terbuka: Kesesuaian Masalah (35%), Fitur/Kapabilitas (25%), Teknologi (15%), Readiness Level (15%), dan Target Pengguna (10%). Setiap hasil menampilkan rincian skor, alasan kecocokan, dan celah evaluasi tanpa kotak hitam.',
  },
  {
    id: 'faq-6',
    category: 'readiness',
    question: 'Mengapa mitra pendaftar baru belum langsung bisa mengirim permintaan kolaborasi?',
    answer:
      'Status akun login dipisahkan dari status verifikasi organisasi. Organisasi mitra yang baru mendaftar berstatus Pending Review dan dikunci dari publikasi kebutuhan maupun pengiriman permintaan kolaborasi sampai diperiksa oleh verifikator mitra.',
  },
  {
    id: 'faq-7',
    category: 'privasi',
    question: 'Mengapa verifikasi email siswa belum cukup untuk menerbitkan karya?',
    answer:
      'Email pribadi atau sekolah bukan bukti sah status siswa aktif. Pendaftar siswa wajib melewati antrean School Verifier (dengan prinsip akses minimum) untuk pencocokan referensi sekolah sebelum diteruskan ke persetujuan akhir Platform Admin.',
  },
  {
    id: 'faq-8',
    category: 'privasi',
    question: 'Apa arti prinsip Accepted tidak sama dengan Authorized pada kolaborasi?',
    answer:
      'Hak cipta karya selalu tetap berada pada pencipta. Ketika siswa menerima ajakan diskusi kolaborasi (Accepted), mitra belum otomatis memperoleh izin pakai, akses kode sumber, atau hak komersial sebelum pemilik karya mencatat Consent Record secara eksplisit dengan ruang lingkup dan masa berlaku yang jelas.',
  },
];

const ROLE_PERSPECTIVES = [
  {
    roleTag: 'Skenario Siswa · XI PPLG',
    title: 'Portofolio proyek tidak berhenti di nilai tugas',
    quote:
      'Setiap karya memiliki halaman bukti lengkap, kontributor terkonfirmasi, serta catatan verifikasi kurator sehingga mudah dipresentasikan ke dunia usaha.',
    badge: 'Tim Permanen & Fleksibel',
  },
  {
    roleTag: 'Skenario UMKM · Sawangan',
    title: 'Menemukan solusi yang pas dengan masalah lapangan',
    quote:
      'Alih-alih menebak dari judul proyek, Matchmaker memperlihatkan alasan kenapa sebuah aplikasi stok cocok dengan alur batch produksi keripik.',
    badge: 'Matchmaker 5 Bobot',
  },
  {
    roleTag: 'Skenario School Verifier',
    title: 'Validasi identitas tanpa membuka data berlebih',
    quote:
      'Antrean verifikasi hanya menampilkan kode referensi sekolah dan status email, lalu meneruskan hasil validasi ke Admin tanpa bisa dilompati.',
    badge: 'Least Privilege',
  },
  {
    roleTag: 'Skenario Kurator Readiness',
    title: 'Penilaian RL1 sampai RL9 objektif berbasis bukti',
    quote:
      'Kurator menilai bukti lintas 7 kategori dan menuliskan umpan balik terstruktur. Self-Assessed RL siswa tetap terlihat berdampingan dengan Verified RL.',
    badge: 'Rubrik KL-RL-DRAFT-0.1',
  },
  {
    roleTag: 'Skenario Siswa · XI TJKT',
    title: 'Kontrol penuh atas kode sumber dan hak cipta',
    quote:
      'Menerima ajakan diskusi pengujian Wi-Fi tidak langsung membuka akses privat. Izin diberikan lewat Consent Record terpisah yang bisa dicabut kapan saja.',
    badge: 'Consent Record',
  },
  {
    roleTag: 'Skenario Mitra · Koperasi Gula',
    title: 'Ekspektasi realistis sebelum uji coba lapangan',
    quote:
      'Pemisahan status Verified RL4 dan RL5 membantu pengurus koperasi memahami apakah alat pemantau suhu baru lulus uji lab atau sudah diuji di ruang pengering.',
    badge: 'Transparansi Bukti',
  },
  {
    roleTag: 'Skenario Platform Admin',
    title: 'Moderasi publikasi dan jejak audit append-only',
    quote:
      'Setiap persetujuan akun, moderasi karya, verifikasi mitra, dan penanganan laporan penyalahgunaan tercatat permanen pada Audit Log.',
    badge: 'Audit Log MySQL',
  },
  {
    roleTag: 'Skenario Guru Pembimbing',
    title: 'Pendampingan aman untuk kolaborasi eksternal',
    quote:
      'Kontak pribadi siswa terlindungi dari tampilan publik, sementara ruang lingkup uji coba non-komersial dicatat tertulis bersama durasinya.',
    badge: 'Perlindungan Siswa',
  },
];

const ECOSYSTEM_ROW_1 = [
  'XI PPLG · Rekayasa Perangkat Lunak',
  'XI TJKT · Teknik Jaringan',
  'XI TJA · Teknik Jaringan Akses',
  'DKV · Desain Komunikasi Visual',
  'Sentra Keripik Sawangan (Demo)',
  'Koperasi Gula Cilongok (Demo)',
];

const ECOSYSTEM_ROW_2 = [
  'Unit Kantin D.I. Panjaitan (Demo)',
  'Paguyuban Batik Sokaraja (Demo)',
  'Software & Aplikasi',
  'Cybersecurity & Audit Lab',
  'IoT & Rekayasa Presisi',
  'Multimedia & Desain 300 DPI',
  'Bisnis Digital UMKM',
];

function getCategoryPillClass(catId: CategoryId): string {
  switch (catId) {
    case 'software':
      return 'folio-pill-blue';
    case 'cybersecurity':
      return 'folio-pill-violet';
    case 'iot_engineering':
      return 'folio-pill-emerald';
    case 'multimedia_design':
      return 'folio-pill-amber';
    default:
      return 'folio-pill-neutral';
  }
}

export const HomePage: React.FC = () => {
  const { state, navigate, setRole, theme } = useKaryaLab();
  const quickSearchRef = useRef<HTMLInputElement>(null);

  const publishedProjects = useMemo(
    () => state.projects.filter((p) => p.status === 'Published'),
    [state.projects]
  );
  const publishedNeeds = useMemo(
    () => state.partnerNeeds.filter((n) => n.status === 'Published'),
    [state.partnerNeeds]
  );

  // State interaktif untuk embedded Hero Workspace Window
  const [heroSort, setHeroSort] = useState<'match' | 'rl'>('match');
  const [heroCategory, setHeroCategory] = useState<CategoryId | 'all'>('all');
  const [heroQuery, setHeroQuery] = useState('');

  // Skor Matchmaker berasal dari server (satu permintaan per kebutuhan terbit).
  const { ranks: matchRanks } = useMatchmakerRanks(
    useMemo(() => publishedNeeds.map((n) => n.id), [publishedNeeds]),
    state.matchWeights
  );

  // Pasangan karya-terbaik: skor tertinggi lintas kebutuhan yang sudah diperingkat server.
  const enrichedProjects = useMemo(() => {
    return publishedProjects.map((project) => {
      const matches = publishedNeeds
        .map((need) => {
          const result = (matchRanks[need.id] ?? []).find((r) => r.projectId === project.id);
          return result ? { need, result } : null;
        })
        .filter((entry): entry is { need: typeof publishedNeeds[number]; result: MatchResult } => entry !== null)
        .sort((a, b) => b.result.totalScore - a.result.totalScore);
      return {
        project,
        bestMatch: matches[0] ?? null,
      };
    });
  }, [publishedProjects, publishedNeeds, matchRanks]);

  const filteredHeroRows = useMemo(() => {
    const q = heroQuery.trim().toLowerCase();
    return enrichedProjects
      .filter(({ project }) => {
        if (heroCategory !== 'all' && project.categoryId !== heroCategory) return false;
        if (!q) return true;
        return (
          project.title.toLowerCase().includes(q) ||
          project.major.toLowerCase().includes(q) ||
          project.technologies.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (heroSort === 'rl') {
          const rlA = a.project.verifiedReadinessLevel ?? a.project.selfReadinessLevel;
          const rlB = b.project.verifiedReadinessLevel ?? b.project.selfReadinessLevel;
          return rlB - rlA;
        }
        return (b.bestMatch?.result.totalScore ?? 0) - (a.bestMatch?.result.totalScore ?? 0);
      });
  }, [enrichedProjects, heroCategory, heroQuery, heroSort]);

  // Highlighted top match for Bento 3 Col 3
  const topShowcaseEntry = enrichedProjects[0] ?? null;

  // FAQ state
  const [activeFaqCat, setActiveFaqCat] = useState<FaqCategoryId>('umum');
  const [openFaqId, setOpenFaqId] = useState<string>('faq-1');
  const visibleFaqs = FAQ_ITEMS.filter((item) => item.category === activeFaqCat);

  const unreadNotifCount = state.notifications.filter((n) => !n.read).length;

  return (
    <div className="w-full">
      {/* ===================================================================
          SECTION 1: HERO + ATMOSPHERIC TWILIGHT HORIZON + LIVE WORKSPACE WINDOW
         =================================================================== */}
      <section className="relative overflow-hidden pt-12 sm:pt-16 pb-16 sm:pb-24">
        {/* Header Stack Terpusat */}
        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 text-center space-y-6">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => navigate('about')}
              className="folio-announcement"
            >
              <span>SMK Telkom Purwokerto · SDG 9 Innovation Hub · KL-PD-001</span>
              <span aria-hidden="true" style={{ color: 'var(--ink-secondary)' }}>
                &rsaquo;
              </span>
            </button>
          </div>

          <h1 className="font-editorial-serif text-4xl sm:text-5xl lg:text-[64px] font-semibold leading-[1.03] text-balance">
            Menghubungkan Inovasi Siswa ke Industri Nyata
          </h1>

          <p
            className="mx-auto max-w-2xl text-base sm:text-lg lg:text-[19px] leading-relaxed text-balance"
            style={{ color: 'var(--ink-secondary)' }}
          >
            KaryaLab menghadirkan etalase karya lintas jurusan, verifikasi Readiness Level RL1 sampai RL9 oleh kurator,
            dan Matchmaker berbasis aturan transparan untuk UMKM Banyumas.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate('catalog')}
              className="btn-primary !min-h-[44px] !px-6"
            >
              Jelajahi Katalog Karya
            </button>
            <button
              type="button"
              onClick={() => navigate('matchmaker')}
              className="btn-secondary !min-h-[44px] !px-6"
            >
              Uji Matchmaker
            </button>
          </div>

          <p className="text-xs pt-1" style={{ color: 'var(--ink-secondary)' }}>
            Didukung{' '}
            <button
              type="button"
              onClick={() => navigate('about')}
              className="underline underline-offset-4 cursor-pointer"
              style={{ color: 'var(--ink-primary)' }}
            >
              MySQL 9 & 6 Peran Terverifikasi
            </button>{' '}
            · Hak karya tetap milik pencipta
          </p>
        </div>

        {/* Wrapper Horizon Twilight + Embedded App Workspace Frame */}
        <div className="relative mt-12 sm:mt-16">
          {/* Latar Fotografi Twilight Horizon (halus di belakang workspace persis Folio) */}
          <div
            className="pointer-events-none absolute inset-x-0 -top-24 bottom-0 overflow-hidden"
            aria-hidden="true"
          >
            <img
              src="/assets/folio-horizon-dusk.jpg"
              alt=""
              fetchPriority="high"
              className="h-full w-full object-cover object-center"
              style={{ opacity: theme === 'dark' ? 0.52 : 0.2 }}
            />
            <div
              className="absolute inset-x-0 top-0 h-44"
              style={{
                background: 'linear-gradient(180deg, var(--bg-canvas) 0%, transparent 100%)',
              }}
            />
            <div
              className="absolute inset-x-0 bottom-0 h-40"
              style={{
                background: 'linear-gradient(0deg, var(--bg-canvas) 0%, transparent 100%)',
              }}
            />
          </div>

          {/* Embedded KaryaLab Workspace Window (100% Data Live & Klik-Tembus) */}
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div
              className="rounded-2xl border overflow-hidden"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                boxShadow: 'var(--shadow-panel)',
              }}
            >
              {/* Window Title Bar */}
              <div
                className="px-4 sm:px-5 py-3 border-b flex items-center justify-between gap-3"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex items-center gap-2 shrink-0">
                    <KaryaLabMark className="w-4 h-4" />
                    <span className="text-xs font-semibold">KaryaLab</span>
                  </div>
                  <span className="text-xs" style={{ color: 'var(--border-strong)' }}>
                    /
                  </span>
                  <span className="text-xs font-medium truncate" style={{ color: 'var(--ink-secondary)' }}>
                    Etalase Kesiapan & Kecocokan Karya ★
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono-code px-2.5 py-0.5 rounded-full folio-pill-emerald">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    {publishedProjects.length} Karya Live
                  </span>
                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    className="btn-secondary !min-h-[30px] !py-1 !px-2.5 text-xs"
                  >
                    + Ajukan Karya
                  </button>
                </div>
              </div>

              {/* Workspace Body: Left Sidebar + Right Live Table */}
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Sidebar Kiri (~220px di desktop) */}
                <aside
                  className="hidden lg:flex lg:col-span-3 xl:col-span-2 flex-col border-r p-3 space-y-4 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                  aria-label="Navigasi ruang kerja cepat"
                >
                  <button
                    type="button"
                    onClick={() => quickSearchRef.current?.focus()}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg border cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--ink-secondary)',
                    }}
                  >
                    <span className="inline-flex items-center gap-2">
                      <SearchIcon className="w-3.5 h-3.5" />
                      <span>Aksi Cepat</span>
                    </span>
                    <span className="font-mono-code text-[10px] px-1.5 py-0.5 rounded border" style={{ borderColor: 'var(--border-subtle)' }}>
                      /
                    </span>
                  </button>

                  <div className="space-y-0.5">
                    {[
                      { label: 'Direktori Karya', count: publishedProjects.length, active: true, onClick: () => navigate('catalog') },
                      { label: 'Kebutuhan Mitra', count: publishedNeeds.length, active: false, onClick: () => navigate('needs') },
                      { label: 'Matchmaker', count: undefined, active: false, onClick: () => navigate('matchmaker') },
                      { label: 'Notifikasi', count: unreadNotifCount, active: false, onClick: () => setRole('student') },
                    ].map((nav) => (
                      <button
                        key={nav.label}
                        type="button"
                        onClick={nav.onClick}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg cursor-pointer"
                        style={{
                          backgroundColor: nav.active ? 'var(--bg-subtle)' : 'transparent',
                          color: nav.active ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                          fontWeight: nav.active ? 500 : 400,
                        }}
                      >
                        <span>{nav.label}</span>
                        {nav.count !== undefined && (
                          <span className="font-mono-code text-[10px]" style={{ color: 'var(--ink-secondary)' }}>
                            {nav.count}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="pt-2 border-t space-y-1" style={{ borderColor: 'var(--border-subtle)' }}>
                    <p className="px-2.5 text-[10px] font-mono-code uppercase tracking-wider" style={{ color: 'var(--ink-secondary)' }}>
                      Antrean Peran
                    </p>
                    {[
                      { label: 'School Verifier', action: () => setRole('school_verifier') },
                      { label: 'Kurator RL1-9', action: () => setRole('curator') },
                      { label: 'Platform Admin', action: () => setRole('admin') },
                    ].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={item.action}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg cursor-pointer hover:underline"
                        style={{ color: 'var(--ink-secondary)' }}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </aside>

                {/* Main Canvas Kanan: Filter + Live 6-Column Data Table */}
                <div className="lg:col-span-9 xl:col-span-10 flex flex-col">
                  {/* Canvas Sub-header & Interactive Controls */}
                  <div
                    className="p-4 sm:p-5 border-b space-y-3"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <h2 className="text-base font-semibold">Direktori Inovasi & Readiness</h2>
                        <span className="font-mono-code text-[11px] folio-pill-neutral px-2 py-0.5 rounded-md">
                          {filteredHeroRows.length} baris
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <label htmlFor="hero-table-search" className="sr-only">
                            Cari karya pada pratinjau katalog
                          </label>
                          <input
                            ref={quickSearchRef}
                            id="hero-table-search"
                            type="search"
                            value={heroQuery}
                            onChange={(e) => setHeroQuery(e.target.value)}
                            placeholder="Cari karya atau teknologi..."
                            className="h-8 pl-3 pr-3 rounded-lg border text-xs w-44 sm:w-52"
                            style={{
                              backgroundColor: 'var(--bg-elevated)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--ink-primary)',
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate('matchmaker')}
                          className="btn-secondary !min-h-[32px] !py-1 !px-3 text-xs"
                        >
                          Matchmaker
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('catalog')}
                          className="btn-primary !min-h-[32px] !py-1 !px-3 text-xs"
                        >
                          Semua Karya
                        </button>
                      </div>
                    </div>

                    {/* Filter Chips bergaya Folio */}
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setHeroSort((s) => (s === 'match' ? 'rl' : 'match'))}
                        className="px-2.5 py-1 rounded-md border font-mono-code text-[11px] cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--ink-primary)',
                        }}
                      >
                        Urut: {heroSort === 'match' ? 'Skor Matchmaker' : 'Readiness Level'}
                      </button>

                      <button
                        type="button"
                        onClick={() => setHeroCategory('all')}
                        className={`px-2.5 py-1 rounded-md text-[11px] cursor-pointer ${
                          heroCategory === 'all' ? 'folio-pill-blue font-medium' : 'folio-pill-neutral'
                        }`}
                      >
                        Semua Kategori
                      </button>

                      {CATEGORIES.slice(0, 5).map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setHeroCategory(cat.id)}
                          className={`px-2.5 py-1 rounded-md text-[11px] cursor-pointer ${
                            heroCategory === cat.id ? 'folio-pill-blue font-medium' : 'folio-pill-neutral'
                          }`}
                        >
                          {cat.name.split(' & ')[0]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tabel 6 Kolom (persis kepadatan data Folio Stock Analysis) */}
                  <div className="relative overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr
                          className="border-b font-mono-code text-[11px]"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--ink-secondary)',
                            backgroundColor: 'var(--bg-elevated)',
                          }}
                        >
                          <th className="py-2.5 px-3 font-medium">Karya Siswa</th>
                          <th className="py-2.5 px-2.5 font-medium">Kategori</th>
                          <th className="py-2.5 px-2.5 font-medium">Teknologi</th>
                          <th className="py-2.5 px-2.5 font-medium">Readiness</th>
                          <th className="py-2.5 px-2.5 font-medium">Match</th>
                          <th className="py-2.5 px-3 font-medium">Hak Karya</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                        {filteredHeroRows.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-10 text-center" style={{ color: 'var(--ink-secondary)' }}>
                              Tidak ada karya yang cocok dengan pencarian tersebut.
                            </td>
                          </tr>
                        ) : (
                          filteredHeroRows.map(({ project, bestMatch }) => {
                            const cat = getCategoryById(project.categoryId);
                            const initials = project.title.slice(0, 2).toUpperCase();
                            return (
                              <tr
                                key={project.id}
                                onClick={() => navigate('project_detail', { projectId: project.id })}
                                className="cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
                                style={{ borderColor: 'var(--border-subtle)' }}
                              >
                                <td className="py-3 px-3">
                                  <div className="flex items-center gap-2 min-w-[175px] max-w-[235px]">
                                    <span
                                      className="w-6 h-6 rounded-md font-mono-code text-[10px] font-semibold inline-flex items-center justify-center shrink-0 border"
                                      style={{
                                        backgroundColor: 'var(--bg-subtle)',
                                        borderColor: 'var(--border-strong)',
                                        color: 'var(--ink-primary)',
                                      }}
                                    >
                                      {initials}
                                    </span>
                                    <div className="min-w-0">
                                      <div className="font-medium truncate" style={{ color: 'var(--ink-primary)' }}>
                                        {project.title}
                                      </div>
                                      <div className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                                        {project.major} · {project.ownershipType === 'team' ? 'Tim' : 'Individu'}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3 px-2.5 whitespace-nowrap">
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-medium ${getCategoryPillClass(
                                      project.categoryId
                                    )}`}
                                  >
                                    {cat.name.split(' & ')[0]}
                                  </span>
                                </td>
                                <td className="py-3 px-2.5">
                                  <div className="flex flex-wrap gap-1 min-w-[115px] max-w-[165px]">
                                    {project.technologies.slice(0, 2).map((tech) => (
                                      <span
                                        key={tech}
                                        className="folio-pill-neutral px-1.5 py-0.5 rounded text-[10.5px] truncate max-w-[96px]"
                                      >
                                        {tech}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                <td className="py-3 px-2.5 whitespace-nowrap">
                                  <div className="flex items-center gap-1.5">
                                    {project.verifiedReadinessLevel ? (
                                      <span className="folio-pill-emerald font-mono-code px-2 py-0.5 rounded-md text-[11px] font-medium">
                                        Ver RL{project.verifiedReadinessLevel}
                                      </span>
                                    ) : (
                                      <span className="folio-pill-amber font-mono-code px-2 py-0.5 rounded-md text-[11px] font-medium">
                                        Pending
                                      </span>
                                    )}
                                    <span
                                      className="font-mono-code text-[10px]"
                                      style={{ color: 'var(--ink-secondary)' }}
                                    >
                                      Self RL{project.selfReadinessLevel}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-3 px-2.5 whitespace-nowrap">
                                  {bestMatch ? (
                                    <span className="folio-pill-violet font-mono-code px-2 py-0.5 rounded-md text-[11px] font-semibold">
                                      {bestMatch.result.totalScore}/100
                                    </span>
                                  ) : (
                                    <span style={{ color: 'var(--ink-secondary)' }}>-</span>
                                  )}
                                </td>
                                <td className="py-3 px-3 whitespace-nowrap">
                                  <span className="inline-flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--brand-teal)' }}>
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                    Terlindungi
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>

                    {/* Bottom subtle veil persis penutup tabel Folio */}
                    <div
                      className="pointer-events-none h-10 -mt-10 relative z-10"
                      style={{
                        background: 'linear-gradient(0deg, var(--bg-surface) 0%, transparent 100%)',
                      }}
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          SECTION 2: DUAL-ROW ECOSYSTEM & PARTNER MARQUEE
         =================================================================== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-6">
        <p className="folio-eyebrow text-center">
          EKOSISTEM JURUSAN, MITRA UMKM & KATEGORI KARYALAB
        </p>

        <div className="space-y-3 overflow-hidden folio-marquee-mask">
          <div className="folio-marquee-track gap-8 sm:gap-12">
            {[...ECOSYSTEM_ROW_1, ...ECOSYSTEM_ROW_1].map((label, idx) => (
              <span
                key={`r1-${idx}`}
                className="text-sm sm:text-base font-medium whitespace-nowrap tracking-[-0.01em]"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {label}
              </span>
            ))}
          </div>
          <div className="folio-marquee-track-reverse gap-8 sm:gap-12">
            {[...ECOSYSTEM_ROW_2, ...ECOSYSTEM_ROW_2].map((label, idx) => (
              <span
                key={`r2-${idx}`}
                className="text-sm sm:text-base font-medium whitespace-nowrap tracking-[-0.01em] opacity-80"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================
          SECTION 3: 3-COLUMN JOINED BENTO ("CARA KERJA")
         =================================================================== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 sm:py-28 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-7 space-y-3">
            <p className="folio-eyebrow">CARA KERJA</p>
            <h2 className="font-editorial-serif text-3xl sm:text-4xl lg:text-[48px] font-semibold leading-[1.06]">
              Semua alur verifikasi dan kolaborasi, dalam satu ruang kerja
            </h2>
          </div>
          <div className="lg:col-span-5 lg:text-right">
            <p className="text-sm sm:text-base leading-relaxed lg:ml-auto max-w-md" style={{ color: 'var(--ink-secondary)' }}>
              Dari registrasi siswa hingga Consent Record mitra, setiap tahap memiliki penanggung jawab dan bukti
              terpisah sesuai KL-PD-001.
            </p>
          </div>
        </div>

        {/* Single Joined 3-Col Hairline Container */}
        <div
          className="rounded-2xl border overflow-hidden grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {/* Col 1: Verifikasi siswa berlapis */}
          <div className="p-6 sm:p-8 flex flex-col justify-between gap-8">
            <div className="relative h-56 flex flex-col justify-center gap-2.5 overflow-hidden">
              {state.students.slice(0, 3).map((stu, idx) => {
                const isApproved = stu.verificationStatus === 'Approved';
                return (
                  <div
                    key={stu.id}
                    className="p-3 rounded-xl border flex items-center justify-between gap-3"
                    style={{
                      backgroundColor: idx === 0 ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                      borderColor: idx === 0 ? 'var(--border-strong)' : 'var(--border-subtle)',
                      opacity: idx === 2 ? 0.65 : 1,
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-full inline-flex items-center justify-center text-[11px] font-mono-code shrink-0 ${
                          isApproved ? 'folio-pill-emerald' : 'folio-pill-amber'
                        }`}
                      >
                        {isApproved ? '✓' : '…'}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate">{stu.displayName}</div>
                        <div className="text-[11px] truncate" style={{ color: 'var(--ink-secondary)' }}>
                          {stu.major} · {stu.verificationStatus}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-mono-code px-2 py-0.5 rounded-full shrink-0 ${
                        isApproved ? 'folio-pill-emerald' : 'folio-pill-blue'
                      }`}
                    >
                      {isApproved ? 'Approved' : 'Antrean'}
                    </span>
                  </div>
                );
              })}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-14"
                style={{ background: 'linear-gradient(0deg, var(--bg-surface) 0%, transparent 100%)' }}
                aria-hidden="true"
              />
            </div>

            <div className="space-y-2 text-center">
              <h3 className="text-base font-semibold">Verifikasi siswa berlapis</h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Verifikasi email tidak otomatis mengesahkan identitas. School Verifier memvalidasi status siswa sebelum
                persetujuan akhir Platform Admin.
              </p>
            </div>
          </div>

          {/* Col 2: Enam peran dengan batas akses tegas */}
          <div className="p-6 sm:p-8 flex flex-col justify-between gap-8">
            <div className="relative h-56 flex items-center justify-center">
              {/* Kartu latar kiri */}
              <div
                className="hidden sm:block absolute left-1 top-8 w-36 p-3 rounded-xl border opacity-60 scale-95"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
                aria-hidden="true"
              >
                <div className="text-[11px] font-medium">School Verifier</div>
                <div className="text-[10px] mt-1" style={{ color: 'var(--ink-secondary)' }}>
                  Akses minimum
                </div>
              </div>

              {/* Kartu latar kanan */}
              <div
                className="hidden sm:block absolute right-1 bottom-8 w-36 p-3 rounded-xl border opacity-60 scale-95"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
                aria-hidden="true"
              >
                <div className="text-[11px] font-medium">Platform Admin</div>
                <div className="text-[10px] mt-1" style={{ color: 'var(--ink-secondary)' }}>
                  Moderasi & Audit
                </div>
              </div>

              {/* Kartu utama tengah bergaya Slack card Folio */}
              <div
                className="relative z-10 w-64 p-4 rounded-xl border space-y-3"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                  boxShadow: 'var(--shadow-panel)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="w-8 h-8 rounded-lg folio-pill-blue inline-flex items-center justify-center">
                    <ShieldCheckIcon className="w-4 h-4" />
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full folio-pill-emerald text-[10px] font-mono-code">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Aktif
                  </span>
                </div>
                <div>
                  <div className="text-sm font-semibold">Kurator Readiness</div>
                  <p className="text-[11px] mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
                    Menetapkan Verified RL1 sampai RL9 lintas 7 kategori.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRole('curator')}
                  className="btn-secondary w-full !min-h-[34px] !py-1 text-xs"
                >
                  Coba Ruang Kurator
                </button>
              </div>
            </div>

            <div className="space-y-2 text-center">
              <h3 className="text-base font-semibold">Enam peran dengan akses tegas</h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Pengunjung, Siswa, Mitra UMKM, School Verifier, Kurator RL, dan Platform Admin dipisahkan agar tiap
                keputusan akuntabel.
              </p>
            </div>
          </div>

          {/* Col 3: Matchmaker transparan berbasis aturan */}
          <div className="p-6 sm:p-8 flex flex-col justify-between gap-8">
            <div className="h-56 flex flex-col justify-center gap-2.5">
              <div
                className="self-end max-w-[88%] px-3 py-2 rounded-xl border text-[11px]"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--ink-primary)',
                }}
              >
                Cari karya untuk: pencatatan stok bahan baku & batch goreng keripik
              </div>

              {topShowcaseEntry && (
                <div
                  className="p-3.5 rounded-xl border space-y-2"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">{topShowcaseEntry.project.title}</span>
                    <span className="folio-pill-emerald font-mono-code text-[11px] px-2 py-0.5 rounded-full">
                      {topShowcaseEntry.bestMatch?.result.totalScore ?? 85}/100
                    </span>
                  </div>
                  <div className="font-mono-code text-[10px]" style={{ color: 'var(--ink-secondary)' }}>
                    35% Masalah · 25% Fitur · 15% Tech · 15% RL · 10% Target
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('matchmaker', { needId: topShowcaseEntry.bestMatch?.need.id })}
                    className="text-[11px] font-medium inline-flex items-center gap-1 hover:underline cursor-pointer"
                    style={{ color: 'var(--brand-crimson)' }}
                  >
                    <span>↳ Buka rincian skor & ajukan kolaborasi</span>
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2 text-center">
              <h3 className="text-base font-semibold">Matchmaker tanpa kotak hitam</h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Rekomendasi mitra memakai lima bobot aturan terbuka lengkap dengan alasan kecocokan dan celah evaluasi
                yang bisa dikalibrasi.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          SECTION 4: 2+3 ASYMMETRIC DOT-GRID BENTO
         =================================================================== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-20 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-7 space-y-3">
            <p className="folio-eyebrow">ARSITEKTUR TATA KELOLA</p>
            <h2 className="font-editorial-serif text-3xl sm:text-4xl lg:text-[48px] font-semibold leading-[1.06]">
              Setiap sudut tata kelola karya, terukur dari ide sampai implementasi
            </h2>
          </div>
          <div className="lg:col-span-5 lg:text-right">
            <p className="text-sm sm:text-base leading-relaxed lg:ml-auto max-w-md" style={{ color: 'var(--ink-secondary)' }}>
              Dirancang khusus untuk kebutuhan sekolah kejuruan dan UMKM lokal: aman bagi siswa, jujur pada bukti, dan
              siap diaudit.
            </p>
          </div>
        </div>

        {/* Row 1: 7-col Wide Workflow Node Card + 5-col Narrow Active Partner Needs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Wide Card: Alur Verifikasi, Kurasi & Consent */}
          <div
            className="lg:col-span-7 rounded-2xl border p-6 sm:p-8 folio-dot-grid flex flex-col justify-between gap-8 overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="space-y-2 max-w-xl">
              <h3 className="text-lg font-semibold">Alur verifikasi, kurasi & izin hak karya</h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Rangkaian guard otorisasi memastikan tidak ada akun siswa, karya publik, atau izin pakai mitra yang
                melompati tahap verifikasi.
              </p>
            </div>

            {/* Workflow Graph Canvas bergaya Folio Data Automations */}
            <div className="relative py-2 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              {/* Node Kiri */}
              <div className="sm:col-span-5 space-y-1.5">
                <span className="inline-flex items-center gap-1 text-[10px] font-mono-code px-2 py-0.5 rounded-full folio-pill-emerald">
                  ✓ Terverifikasi
                </span>
                <div
                  className="p-3.5 rounded-xl border space-y-1"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">Validasi Identitas</span>
                    <span className="font-mono-code text-[10px] folio-pill-neutral px-1.5 py-0.5 rounded">
                      School + Admin
                    </span>
                  </div>
                  <p className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                    Pencocokan referensi sekolah sebelum aktivasi penuh.
                  </p>
                </div>
              </div>

              {/* Garis cabang tengah */}
              <div className="hidden sm:flex sm:col-span-1 flex-col items-center justify-center gap-10" aria-hidden="true">
                <div className="w-full h-px bg-emerald-500/60" />
                <div className="w-full h-px bg-blue-500/60" />
              </div>

              {/* Dua Node Cabang Kanan */}
              <div className="sm:col-span-6 space-y-3">
                <div className="space-y-1">
                  <span className="inline-flex text-[10px] font-mono-code px-2 py-0.5 rounded-full folio-pill-neutral">
                    Jalur Kurasi Bukti
                  </span>
                  <div
                    className="p-3.5 rounded-xl border space-y-1"
                    style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">Penetapan Verified RL1-9</span>
                      <span className="font-mono-code text-[10px] folio-pill-violet px-1.5 py-0.5 rounded">
                        Kurator
                      </span>
                    </div>
                    <p className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      Terpisah dari Self-Assessed RL bersama catatan tertulis.
                    </p>
                  </div>
                </div>

                <div className="flex items-end gap-2">
                  <div className="flex-1 space-y-1">
                    <span className="inline-flex text-[10px] font-mono-code px-2 py-0.5 rounded-full folio-pill-blue">
                      ↻ Consent Terpisah
                    </span>
                    <div
                      className="p-3.5 rounded-xl border space-y-1"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'rgba(16, 185, 129, 0.35)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">Consent Record Sah</span>
                        <span className="font-mono-code text-[10px] folio-pill-emerald px-1.5 py-0.5 rounded">
                          KL-CONSENT
                        </span>
                      </div>
                      <p className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                        Accepted tidak sama dengan Authorized; hak cipta aman.
                      </p>
                    </div>
                  </div>

                  {/* Glowing blue + quick-action FAB persis Folio */}
                  <button
                    type="button"
                    onClick={() => navigate('register')}
                    title="Daftarkan siswa atau mitra baru"
                    aria-label="Daftarkan siswa atau mitra baru"
                    className="w-11 h-11 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-semibold text-lg inline-flex items-center justify-center shrink-0 cursor-pointer shadow-lg shadow-blue-600/35"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Narrow Card: Kebutuhan Mitra Aktif (bergaya Folio Suggested Queries) */}
          <div
            className="lg:col-span-5 rounded-2xl border p-6 sm:p-8 folio-dot-grid flex flex-col justify-between gap-6 overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">Kebutuhan mitra siap dicocokkan</h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Klik salah satu kebutuhan UMKM terpublikasi di bawah untuk langsung melihat peringkat karya di
                Matchmaker.
              </p>
            </div>

            <div className="relative space-y-2 py-2">
              {publishedNeeds.map((need, idx) => {
                const isFeatured = idx === 1 || (publishedNeeds.length === 1 && idx === 0);
                return (
                  <button
                    key={need.id}
                    type="button"
                    onClick={() => navigate('matchmaker', { needId: need.id })}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer"
                    style={{
                      backgroundColor: isFeatured ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                      borderColor: isFeatured ? 'var(--border-strong)' : 'var(--border-subtle)',
                      opacity: idx === 0 || idx === publishedNeeds.length - 1 ? 0.78 : 1,
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isFeatured ? 'bg-emerald-400' : 'bg-blue-400'
                        }`}
                      />
                      <span className="text-xs font-medium truncate">{need.title}</span>
                    </div>
                    <span className="font-mono-code text-[10px] shrink-0" style={{ color: 'var(--ink-secondary)' }}>
                      RL{need.minReadinessLevel}+
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Row 2: 3 Equal Bento Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1: Lintas 7 Kategori (Concentric Orbital Rings) */}
          <div
            className="rounded-2xl border p-6 sm:p-7 flex flex-col justify-between gap-6"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold">Inklusif lintas 7 kategori</h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Software, AI, Cybersecurity, IoT, Desain, Bisnis Digital, dan Sosial dinilai adil tanpa wajib kode
                sumber.
              </p>
            </div>

            <div className="relative h-44 flex items-center justify-center overflow-hidden">
              <div
                className="w-40 h-40 rounded-full border border-dashed flex items-center justify-center"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                <div
                  className="w-24 h-24 rounded-full border flex items-center justify-center"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
                >
                  <span className="font-mono-code text-xs font-semibold">RL1-9</span>
                </div>
              </div>
              <span className="absolute top-3 left-4 folio-pill-blue text-[10px] font-mono-code px-2 py-0.5 rounded-full">
                Software
              </span>
              <span className="absolute top-4 right-4 folio-pill-amber text-[10px] font-mono-code px-2 py-0.5 rounded-full">
                Desain 300 DPI
              </span>
              <span className="absolute bottom-3 left-5 folio-pill-emerald text-[10px] font-mono-code px-2 py-0.5 rounded-full">
                IoT Lab
              </span>
              <span className="absolute bottom-4 right-4 folio-pill-violet text-[10px] font-mono-code px-2 py-0.5 rounded-full">
                Bisnis UMKM
              </span>
            </div>
          </div>

          {/* Card 2: Pemisahan Self vs Verified RL */}
          <div
            className="rounded-2xl border p-6 sm:p-7 flex flex-col justify-between gap-6"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold">Self vs Verified RL terpisah</h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Klaim mandiri siswa tidak pernah menimpa keputusan kurator. Riwayat kurasi tersimpan terbuka.
              </p>
            </div>

            <div className="space-y-2.5">
              <div
                className="px-3 py-2 rounded-xl border text-xs flex items-center justify-between"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
              >
                <span style={{ color: 'var(--ink-secondary)' }}>Pengajuan Siswa (Self)</span>
                <span className="folio-pill-amber font-mono-code text-[11px] px-2 py-0.5 rounded">RL6</span>
              </div>
              <div
                className="px-3 py-2.5 rounded-xl border space-y-1.5"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-strong)' }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">Penetapan Kurator</span>
                  <span className="folio-pill-emerald font-mono-code text-[11px] px-2 py-0.5 rounded font-semibold">
                    Verified RL5
                  </span>
                </div>
                <p className="text-[11px] leading-snug" style={{ color: 'var(--ink-secondary)' }}>
                  Validasi simulasi UMKM terpenuhi; butuh uji beban musiman untuk naik ke RL6.
                </p>
              </div>
            </div>
          </div>

          {/* Card 3: Linimasa Audit Append-Only */}
          <div
            className="rounded-2xl border p-6 sm:p-7 flex flex-col justify-between gap-6"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold">Linimasa audit append-only</h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Setiap validasi, moderasi, dan pencatatan Consent terekam kronologis di tabel `audit_logs` MySQL.
              </p>
            </div>

            <div className="space-y-3">
              {state.auditLogs.slice(0, 3).map((entry) => (
                <div key={entry.id} className="flex items-start gap-2.5 text-xs">
                  <span className="w-6 h-6 rounded-md folio-pill-blue inline-flex items-center justify-center shrink-0 mt-0.5 font-mono-code text-[10px]">
                    ✓
                  </span>
                  <div className="min-w-0">
                    <div className="font-medium truncate">{entry.action}</div>
                    <div className="text-[11px] truncate" style={{ color: 'var(--ink-secondary)' }}>
                      {entry.objectLabel} · {entry.occurredAt.slice(0, 10)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          SECTION 5: INTERACTIVE 4-TAB WORKSPACE SHOWCASE
         =================================================================== */}
      <FolioShowcaseTabs />

      {/* ===================================================================
          SECTION 6: 4-COLUMN ECOSYSTEM ROLE PERSPECTIVES (HONEST SCENARIOS)
         =================================================================== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-7 space-y-3">
            <p className="folio-eyebrow">MANFAAT LINTAS PERAN</p>
            <h2 className="font-editorial-serif text-3xl sm:text-4xl lg:text-[48px] font-semibold leading-[1.06]">
              Dirancang untuk seluruh ekosistem SMK Telkom Purwokerto
            </h2>
          </div>
          <div className="lg:col-span-5 lg:text-right">
            <p className="text-sm sm:text-base leading-relaxed lg:ml-auto max-w-md" style={{ color: 'var(--ink-secondary)' }}>
              Ringkasan skenario peran yang didukung KaryaLab dari dokumen perencanaan KL-PD-001 (tanpa testimoni
              fiktif).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ROLE_PERSPECTIVES.map((item) => (
            <article
              key={item.roleTag}
              className="rounded-2xl border p-5 flex flex-col justify-between gap-4"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-[10px] uppercase tracking-wider" style={{ color: 'var(--ink-secondary)' }}>
                    {item.roleTag}
                  </span>
                </div>
                <h3 className="text-sm font-semibold leading-snug">{item.title}</h3>
                <p className="text-xs sm:text-[13px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {item.quote}
                </p>
              </div>
              <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <span className="folio-pill-neutral font-mono-code text-[10px] px-2 py-0.5 rounded-full">
                  {item.badge}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ===================================================================
          SECTION 7: CATEGORIZED STICKY-SIDEBAR FAQS
         =================================================================== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-5">
            <h2 className="font-editorial-serif text-3xl sm:text-4xl lg:text-[44px] font-semibold leading-[1.08]">
              Pertanyaan Umum
            </h2>
          </div>
          <div className="lg:col-span-7 lg:text-right">
            <p className="text-sm sm:text-base lg:ml-auto max-w-lg" style={{ color: 'var(--ink-secondary)' }}>
              Ringkasan kebijakan tata kelola, skala kesiapan, dan hak karya. Pelajari spesifikasi lengkap di halaman{' '}
              <button
                type="button"
                onClick={() => navigate('about')}
                className="underline underline-offset-4 cursor-pointer"
                style={{ color: 'var(--ink-primary)' }}
              >
                Tata Kelola KaryaLab
              </button>
              .
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sticky Sidebar Kategori */}
          <div className="lg:col-span-3 lg:sticky lg:top-24 flex lg:flex-col gap-2 overflow-x-auto pb-1">
            {FAQ_CATEGORIES.map((cat) => {
              const active = activeFaqCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveFaqCat(cat.id);
                    const first = FAQ_ITEMS.find((f) => f.category === cat.id);
                    if (first) setOpenFaqId(first.id);
                  }}
                  className="text-left px-3 py-2 rounded-lg text-sm whitespace-nowrap cursor-pointer"
                  style={{
                    color: active ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    backgroundColor: active ? 'var(--bg-subtle)' : 'transparent',
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Daftar Accordion */}
          <div className="lg:col-span-9 space-y-2.5">
            {visibleFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="rounded-xl border transition-colors"
                  style={{
                    backgroundColor: isOpen ? 'var(--bg-surface)' : 'transparent',
                    borderColor: isOpen ? 'var(--border-strong)' : 'var(--border-subtle)',
                  }}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer min-h-[52px]"
                  >
                    <span className="text-sm sm:text-[15px] font-medium" style={{ color: 'var(--ink-primary)' }}>
                      {faq.question}
                    </span>
                    <span
                      className="font-mono-code text-sm shrink-0"
                      style={{ color: 'var(--ink-secondary)' }}
                      aria-hidden="true"
                    >
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && (
                    <div
                      className="px-5 pb-5 text-sm leading-relaxed enter-gentle"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================================================================
          SECTION 8: ATMOSPHERIC TWILIGHT FINAL CTA BANNER
         =================================================================== */}
      <section className="relative overflow-hidden py-24 sm:py-32 px-4 sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <img
            src="/assets/folio-horizon-dusk.jpg"
            alt=""
            className="h-full w-full object-cover object-bottom"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, var(--bg-canvas) 0%, rgba(10,10,10,0.68) 28%, rgba(10,10,10,0.78) 74%, var(--bg-canvas) 100%)',
            }}
          />
        </div>

        <div className="relative z-10 mx-auto max-w-3xl text-center space-y-6">
          <h2
            className="font-editorial-serif text-4xl sm:text-5xl lg:text-[68px] font-semibold leading-[1.03] text-balance"
            style={{ color: '#fafafa' }}
          >
            Wujudkan kolaborasi inovasi siswa yang terukur.
          </h2>
          <p
            className="mx-auto max-w-xl text-base sm:text-lg leading-relaxed"
            style={{ color: '#d4d4d8' }}
          >
            Jelajahi etalase karya terkurasi SMK Telkom Purwokerto, uji transparansi skor Matchmaker, atau simulasikan
            seluruh 6 peran tata kelola sekarang juga.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('catalog')}
              className="btn-pill-cta"
            >
              Mulai Eksplorasi KaryaLab
            </button>
            <button
              type="button"
              onClick={() => navigate('register')}
              className="inline-flex items-center justify-center min-h-[46px] px-6 rounded-full border text-sm font-medium cursor-pointer"
              style={{
                borderColor: 'rgba(255,255,255,0.32)',
                backgroundColor: 'rgba(10,10,10,0.45)',
                color: '#fafafa',
              }}
            >
              Daftar Siswa / Mitra
            </button>
          </div>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-4 text-xs" style={{ color: '#d4d4d8' }}>
            <span className="inline-flex items-center gap-1.5">
              <CheckIcon className="w-3.5 h-3.5 text-emerald-400" />
              Database MySQL 9 Aktif
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckIcon className="w-3.5 h-3.5 text-emerald-400" />
              Verifikasi RL1 sampai RL9
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckIcon className="w-3.5 h-3.5 text-emerald-400" />
              Hak Karya Terlindungi
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
