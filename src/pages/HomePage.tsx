import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useKaryaLab } from '../store/KaryaLabContext';
import { CATEGORIES, getCategoryById } from '../domain/readiness';
import { DEFAULT_MATCH_WEIGHTS } from '../domain/matchmaker';
import { getNeedPhoto, getProjectPhoto } from '../components/ProjectVisualPreview';
import { CheckIcon, ShieldCheckIcon } from '../components/Icons';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const useIso = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type PillarIconId = 'readiness' | 'matchmaker' | 'rights' | 'categories';
type ModuleIconId = 'code' | 'ai' | 'security' | 'iot' | 'design' | 'business' | 'sliders' | 'consent';
type StepIconId = 'verify' | 'rubric' | 'match' | 'shield';

const PillarIcon: React.FC<{ id: PillarIconId }> = ({ id }) => {
  switch (id) {
    case 'readiness':
      return (
        <svg width="46" height="46" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="7" y="13" width="22" height="22" rx="3" />
          <path d="M13 24.5l3.5 3.5L23 20" />
          <path d="M29 19h5a3 3 0 0 0 3-3v-5a3 3 0 0 0-3-3H22a3 3 0 0 0-3 3v2" />
          <circle cx="24" cy="13" r="1.4" fill="currentColor" stroke="none" />
          <circle cx="29" cy="12" r="1.4" fill="currentColor" stroke="none" />
          <circle cx="33" cy="14.5" r="1.4" fill="currentColor" stroke="none" />
          <path d="M24 13l5-1 4 2.5" strokeWidth="1.2" />
          <path d="M12 39h12" />
        </svg>
      );
    case 'matchmaker':
      return (
        <svg width="46" height="46" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="8" y="12" width="32" height="22" rx="3" />
          <path d="M19 34l-2 5h14l-2-5" />
          <path d="M14 19h8M14 24h5M14 29h10" />
          <circle cx="25" cy="19" r="2.2" />
          <circle cx="22" cy="24" r="2.2" />
          <circle cx="27" cy="29" r="2.2" />
          <path d="M27.2 19H34M24.2 24H34M29.2 29H34" />
        </svg>
      );
    case 'rights':
      return (
        <svg width="46" height="46" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M24 14l8 3.2v6.6c0 5-3.2 8.7-8 10.4-4.8-1.7-8-5.4-8-10.4v-6.6L24 14z" />
          <path d="M20.8 24l2.2 2.2 4.4-4.4" />
          <path d="M24 6v4M24 38v4M6 24h4M38 24h4M11.3 11.3l2.8 2.8M33.9 33.9l2.8 2.8M36.7 11.3l-2.8 2.8M14.1 33.9l-2.8 2.8" />
          <path d="M22.2 7.8L24 6l1.8 1.8M22.2 40.2L24 42l1.8-1.8M7.8 22.2L6 24l1.8 1.8M40.2 22.2L42 24l-1.8 1.8" strokeWidth="1.35" />
        </svg>
      );
    case 'categories':
      return (
        <svg width="46" height="46" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="10" width="13" height="13" rx="3" />
          <rect x="26" y="10" width="13" height="13" rx="3" />
          <rect x="9" y="27" width="13" height="13" rx="3" />
          <circle cx="32.5" cy="33.5" r="6.5" />
          <path d="M30 33.5h5M32.5 31v5" />
          <path d="M13 16.5h5M30 15l2.5 3 2.5-3M13 33.5l2-2 3 3" />
        </svg>
      );
  }
};

const CornerIcon: React.FC<{ id: ModuleIconId | StepIconId }> = ({ id }) => {
  switch (id) {
    case 'code':
      return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14" />
        </svg>
      );
    case 'ai':
      return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'security':
    case 'shield':
      return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'iot':
      return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="7" y="7" width="10" height="10" rx="2" />
          <path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4" />
        </svg>
      );
    case 'design':
      return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3 3 8l9 5 9-5-9-5z" />
          <path d="m3 13 9 5 9-5M3 18l9 5 9-5" />
        </svg>
      );
    case 'business':
      return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19h16M7 16v-5M12 16V8M17 16v-3" />
        </svg>
      );
    case 'sliders':
    case 'match':
      return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 7h10M18 7h2M4 12h4M12 12h8M4 17h8M16 17h4" />
          <circle cx="16" cy="7" r="2" />
          <circle cx="10" cy="12" r="2" />
          <circle cx="14" cy="17" r="2" />
        </svg>
      );
    case 'consent':
    case 'rubric':
      return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 3h9l4 4v14H6z" />
          <path d="M15 3v4h4M9 13l2 2 4-4" />
        </svg>
      );
    case 'verify':
      return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="9" cy="8" r="3.5" />
          <path d="M3 19a6 6 0 0 1 12 0M15 11l2 2 4-4" />
        </svg>
      );
  }
};

const ABOUT_PILLARS: { icon: PillarIconId; line1: string; line2: string }[] = [
  { icon: 'readiness', line1: 'Kurasi RL1-RL9', line2: 'Objektif' },
  { icon: 'matchmaker', line1: 'Matchmaker', line2: '5 Bobot Terbuka' },
  { icon: 'rights', line1: 'Hak Cipta Tetap', line2: 'Milik Siswa' },
  { icon: 'categories', line1: 'Inklusif Lintas', line2: '7 Kategori' },
];

const MODULE_CARDS = [
  {
    icon: 'code' as ModuleIconId,
    title: 'Software & Aplikasi',
    desc: 'Web dan aplikasi operasional untuk stok bahan baku UMKM, antrean kantin, hingga manajemen layanan lokal.',
    dest: 'catalog' as const,
  },
  {
    icon: 'ai' as ModuleIconId,
    title: 'AI & Analitik Data',
    desc: 'Prediksi tren bahan baku, pengelompokan pola transaksi, dan pengolahan data ringan berbasis bukti nyata.',
    dest: 'catalog' as const,
  },
  {
    icon: 'security' as ModuleIconId,
    title: 'Cybersecurity & Audit',
    desc: 'Pemeriksaan konfigurasi jaringan Wi-Fi etis, segmentasi VLAN kasir, dan mitigasi celah dasar.',
    dest: 'catalog' as const,
  },
  {
    icon: 'iot' as ModuleIconId,
    title: 'IoT & Rekayasa Lab',
    desc: 'Sensor pemantauan kualitas air kolam budidaya, suhu ruang pengering, dan papan indikator ambang batas.',
    dest: 'catalog' as const,
  },
  {
    icon: 'design' as ModuleIconId,
    title: 'Multimedia & Desain',
    desc: 'Etalase fotografi kriya lokal, kemasan siap cetak 300 DPI, dan panduan identitas visual UMKM.',
    dest: 'catalog' as const,
  },
  {
    icon: 'business' as ModuleIconId,
    title: 'Bisnis Digital UMKM',
    desc: 'Pembukuan harian koperasi gula semut, perhitungan margin batch produksi, dan rekap penjualan petani.',
    dest: 'catalog' as const,
  },
  {
    icon: 'sliders' as ModuleIconId,
    title: 'Matchmaker 5 Bobot',
    desc: 'Pencocokan kebutuhan mitra ke karya terpublikasi memakai lima bobot aturan yang bisa dikalibrasi.',
    dest: 'matchmaker' as const,
  },
  {
    icon: 'consent' as ModuleIconId,
    title: 'Consent & Audit Log',
    desc: 'Pemisahan status Accepted dan Authorized dengan catatan izin tertulis dan riwayat audit terverifikasi.',
    dest: 'about' as const,
  },
];

const PROCESS_STEPS = [
  {
    num: '01',
    icon: 'verify' as StepIconId,
    title: 'Validasi Identitas Berlapis',
    desc: 'Akun siswa diverifikasi oleh School Verifier sebelum persetujuan akhir Platform Admin; organisasi mitra diverifikasi proporsional sebelum membuka kebutuhan.',
    bullets: ['Prinsip akses minimum (least privilege) tanpa kontak pribadi publik.', 'Status akun dan status verifikasi dikelola terpisah di server.'],
    bg: 'var(--step-1-bg)',
  },
  {
    num: '02',
    icon: 'rubric' as StepIconId,
    title: 'Kurasi Readiness Level RL1-RL9',
    desc: 'Kurator menilai bukti nyata lintas 7 kategori tanpa memaksakan kode sumber pada karya desain atau bisnis digital.',
    bullets: ['Self-Assessed RL siswa tidak pernah menimpa Verified RL kurator.', 'Setiap keputusan kurator wajib disertai catatan evaluasi tertulis.'],
    bg: 'var(--step-2-bg)',
  },
  {
    num: '03',
    icon: 'match' as StepIconId,
    title: 'Pencocokan Matchmaker Transparan',
    desc: 'Kebutuhan UMKM dicocokkan ke karya terpublikasi memakai bobot Masalah 35%, Fitur 25%, Teknologi 15%, Readiness 15%, dan Target Pengguna 10%.',
    bullets: ['Alasan kecocokan dan celah evaluasi ditampilkan terbuka per komponen.', 'Bobot hipotesis dapat dikalibrasi ulang tanpa AI kotak hitam.'],
    bg: 'var(--step-3-bg)',
  },
  {
    num: '04',
    icon: 'shield' as StepIconId,
    title: 'Kolaborasi & Consent Record Sah',
    desc: 'Menerima ajakan diskusi (Accepted) belum memberi hak pakai atau akses kode sumber sebelum pemilik karya mencatat Consent Record.',
    bullets: ['Hak cipta karya selalu tetap berada di tangan pencipta.', 'Izin demo, uji coba, dan durasi kolaborasi tercatat di riwayat audit.'],
    bg: 'var(--step-4-bg)',
  },
];

const ROLE_STORIES = [
  {
    heading: 'Portofolio Nyata Berbasis Bukti',
    quote:
      'Setiap karya siswa tidak lagi berhenti di nilai tugas akhir. Bukti pengujian, kontributor terkonfirmasi, dan catatan kurator tersusun rapi sehingga mudah dinilai oleh mitra UMKM.',
    author: 'Skenario Siswa · XI PPLG',
    role: 'Pemilik Karya & Tim Permanen',
    avatar: '/assets/projects/stoktani-sawangan.jpg',
  },
  {
    heading: 'Matchmaker Tanpa Kotak Hitam',
    quote:
      'Alih-alih menebak dari judul proyek, rincian lima bobot aturan memperlihatkan secara jujur kenapa sebuah aplikasi stok cocok dengan masalah batch produksi keripik di Sawangan.',
    author: 'Skenario Mitra · Sentra Sawangan',
    role: 'Mitra UMKM Terverifikasi',
    avatar: '/assets/projects/sirekap-gula-semut.jpg',
  },
  {
    heading: 'Ekspektasi Realistis Sebelum Uji Coba',
    quote:
      'Pemisahan Self-Assessed RL dan Verified RL membuat pengurus koperasi langsung memahami apakah prototipe baru lulus simulasi lab atau sudah siap diuji di lapangan.',
    author: 'Skenario Kurator Readiness',
    role: 'Penilai Rubrik KL-RL-0.9',
    avatar: '/assets/projects/jaringaman-audit-wifi.jpg',
  },
  {
    heading: 'Hak Karya dan Privasi Terlindungi',
    quote:
      'Kontak pribadi siswa terlindungi dari tampilan publik, sementara ruang lingkup uji coba non-komersial dan masa berlaku izin dicatat terpisah melalui Consent Record.',
    author: 'Skenario School Verifier & Admin',
    role: 'Tata Kelola & Riwayat Audit',
    avatar: '/assets/projects/etalase-kriya-banyumas.jpg',
  },
];

const ECOSYSTEM_ITEMS = [
  'XI PPLG · Rekayasa Perangkat Lunak',
  'XI TJKT · Jaringan & Keamanan',
  'XII DKV · Desain & Kriya',
  'Sentra Keripik Sawangan',
  'Koperasi Gula Semut Cilongok',
  'Unit Kantin D.I. Panjaitan',
  'UMKM Kopi Banyumas',
  'Kriya Batik Sokaraja',
];

const SECTORS = [
  {
    name: 'Industri Pangan & Olahan UMKM',
    desc: 'Pencatatan stok bahan baku kedelai, minyak goreng, penyusutan, serta perhitungan harga pokok per batch produksi.',
    photo: '/assets/projects/stoktani-sawangan.jpg',
    tag: 'Sentra Sawangan · Banyumas',
  },
  {
    name: 'Agroindustri & Koperasi Desa',
    desc: 'Rekap penjualan harian per petani gula semut, transparansi margin, dan pemantauan kualitas air kolam budidaya.',
    photo: '/assets/projects/sirekap-gula-semut.jpg',
    tag: 'Cilongok · Banyumas',
  },
  {
    name: 'Layanan Kantin & Kawasan Pendidikan',
    desc: 'Antrean digital jam istirahat, katalog menu harian, dan audit keamanan jaringan Wi-Fi secara etis.',
    photo: '/assets/projects/antrikantin-panjaitan.jpg',
    tag: 'Kawasan D.I. Panjaitan',
  },
  {
    name: 'Kuliner & Pengolahan Kopi Lokal',
    desc: 'Digitalisasi pencatatan pasokan biji kopi, katalog produk, dan koneksi mitra kolaborasi skala mikro.',
    photo: '/assets/partners/kopi-banyumas.jpg',
    tag: 'UMKM Kopi Banyumas',
  },
  {
    name: 'Kriya, Batik & Desain Kemasan',
    desc: 'Etalase digital perajin batik tulis dan anyaman bambu dengan panduan visual serta pola cetak siap pakai.',
    photo: '/assets/projects/etalase-kriya-banyumas.jpg',
    tag: 'Sentra Kriya · Sokaraja',
  },
];

const FlipButton: React.FC<{
  label: string;
  onClick: () => void;
  className?: string;
}> = ({ label, onClick, className = 'btn-primary text-sm' }) => (
  <button type="button" onClick={onClick} className={`vlt-flip-btn ${className}`}>
    <span className="vlt-flip-track" data-label={`${label} ↗`}>
      <span>
        {label} <span aria-hidden="true">&#8599;</span>
      </span>
    </span>
  </button>
);

export const HomePage: React.FC = () => {
  const { state, navigate } = useKaryaLab();
  const rootRef = useRef<HTMLDivElement | null>(null);

  const publishedProjects = useMemo(
    () => state.projects.filter((p) => p.status === 'Published'),
    [state.projects]
  );
  const publishedNeeds = useMemo(
    () => state.partnerNeeds.filter((n) => n.status === 'Published'),
    [state.partnerNeeds]
  );
  const verifiedPartners = useMemo(
    () => state.partners.filter((p) => p.verificationStatus === 'Verified'),
    [state.partners]
  );

  const [activeStory, setActiveStory] = useState(0);
  const [storyPaused, setStoryPaused] = useState(false);
  const [activeSector, setActiveSector] = useState(0);
  const [selectedNeedId, setSelectedNeedId] = useState<string>('');

  const activeNeed =
    publishedNeeds.find((n) => n.id === selectedNeedId) ?? publishedNeeds[0] ?? null;

  // Auto-rotate role stories every 6.5s (pauses on hover/focus)
  useEffect(() => {
    if (storyPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      setActiveStory((prev) => (prev + 1) % ROLE_STORIES.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, [storyPaused]);

  useIso(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root);

      // 1. Hero staggered rise entrance
      const heroTl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      heroTl
        .from(q('[data-vlt-hero-copy]'), { y: 26, autoAlpha: 0, duration: 0.95, stagger: 0.09 }, 0.04)
        .from(q('[data-vlt-hero-frame]'), { y: 40, autoAlpha: 0, scale: 0.97, duration: 1.1 }, 0.2)
        .from(q('[data-vlt-hero-stat]'), { y: 22, autoAlpha: 0, scale: 0.92, duration: 0.85, stagger: 0.12 }, 0.4);

      // 2. Hero photo subtle zoom + opposing parallax on floating stat cards
      const heroWrap = root.querySelector('[data-vlt-hero-wrap]');
      if (heroWrap) {
        gsap.fromTo(
          q('[data-vlt-hero-img]'),
          { scale: 1.09 },
          {
            scale: 1,
            ease: 'none',
            scrollTrigger: { trigger: heroWrap, start: 'top bottom', end: 'bottom top', scrub: true },
          }
        );
        gsap.to(q('[data-vlt-stat-left]'), {
          y: -26,
          ease: 'none',
          scrollTrigger: { trigger: heroWrap, start: 'top 80%', end: 'bottom top', scrub: true },
        });
        gsap.to(q('[data-vlt-stat-right]'), {
          y: 26,
          ease: 'none',
          scrollTrigger: { trigger: heroWrap, start: 'top 80%', end: 'bottom top', scrub: true },
        });
      }

      // 3. About H2 word-by-word scroll-fill opacity (Veltro about-scroll-fill)
      const words = root.querySelectorAll('[data-vlt-word]');
      if (words.length > 0) {
        gsap.fromTo(
          words,
          { opacity: 0.2 },
          {
            opacity: 1,
            stagger: 0.07,
            ease: 'none',
            scrollTrigger: {
              trigger: root.querySelector('[data-vlt-about-h2]'),
              start: 'top 86%',
              end: 'top 38%',
              scrub: true,
            },
          }
        );
      }

      // 4. Double-arc circular photos gentle counter-drift on scroll
      const arcWrap = root.querySelector('[data-vlt-arc-wrap]');
      if (arcWrap) {
        gsap.fromTo(
          q('[data-vlt-arc-main]'),
          { y: 18 },
          { y: -18, ease: 'none', scrollTrigger: { trigger: arcWrap, start: 'top bottom', end: 'bottom top', scrub: true } }
        );
        gsap.fromTo(
          q('[data-vlt-arc-side]'),
          { y: -14 },
          { y: 18, ease: 'none', scrollTrigger: { trigger: arcWrap, start: 'top bottom', end: 'bottom top', scrub: true } }
        );
      }

      // 5. Animated KPI counters (Veltro has-animated-number)
      (Array.from(root.querySelectorAll('[data-vlt-count]')) as HTMLElement[]).forEach((el) => {
        const target = Number(el.dataset.vltCount || 0);
        const prefix = el.dataset.vltPrefix || '';
        const suffix = el.dataset.vltSuffix || '';
        const obj = { v: 0 };
        gsap.to(obj, {
          v: target,
          duration: 1.4,
          ease: 'power3.out',
          onUpdate: () => {
            el.textContent = `${prefix}${Math.round(obj.v)}${suffix}`;
          },
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        });
      });

      // 6. Staggered reveal batches for section headers, circular cards, module cards, and need cards
      const revealEls = Array.from(root.querySelectorAll('[data-vlt-rise]')) as HTMLElement[];
      if (revealEls.length > 0) {
        gsap.set(revealEls, { autoAlpha: 0, y: 28 });
        ScrollTrigger.batch(revealEls, {
          start: 'top 90%',
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              duration: 0.85,
              ease: 'power3.out',
              stagger: 0.065,
              overwrite: true,
              clearProps: 'transform,opacity,visibility',
            }),
        });
      }

      // 7. Veltro portfolio-motion-grid: curtain reveal + opposing parallax on desktop
      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px)', () => {
        (Array.from(root.querySelectorAll('[data-vlt-port-card]')) as HTMLElement[]).forEach((card) => {
          const isNarrow = card.dataset.vltPortCard === 'narrow';
          gsap.fromTo(
            card,
            { y: isNarrow ? 26 : -10 },
            {
              y: isNarrow ? -26 : 14,
              ease: 'none',
              scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true },
            }
          );
        });
      });

      (Array.from(root.querySelectorAll('[data-vlt-port-img]')) as HTMLElement[]).forEach((imgBox) => {
        gsap.fromTo(
          imgBox,
          { clipPath: 'inset(6% 0% 6% 0% round 18px)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 16px)',
            duration: 0.9,
            ease: 'expo.out',
            scrollTrigger: { trigger: imgBox, start: 'top 88%', once: true },
          }
        );
      });

      // 8. Veltro sticky stacking depth on Alur Solusi cards (previous card subtly scales back)
      const stepCards = Array.from(root.querySelectorAll('[data-vlt-step-card]')) as HTMLElement[];
      stepCards.forEach((card, i) => {
        if (i === stepCards.length - 1) return;
        const nextCard = stepCards[i + 1];
        gsap.to(card, {
          scale: 0.96,
          opacity: 0.84,
          ease: 'none',
          scrollTrigger: {
            trigger: nextCard,
            start: 'top 65%',
            end: 'top 20%',
            scrub: true,
          },
        });
      });

      // 9. Mid-page CTA diagonal arc photo smooth unveil
      const ctaImg = root.querySelector('[data-vlt-cta-img]');
      if (ctaImg) {
        gsap.fromTo(
          ctaImg,
          { xPercent: 6, scale: 1.09 },
          {
            xPercent: 0,
            scale: 1,
            ease: 'none',
            scrollTrigger: { trigger: ctaImg, start: 'top bottom', end: 'bottom top', scrub: true },
          }
        );
      }
    }, root);

    const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => {
      cancelAnimationFrame(raf);
      ctx.revert();
    };
  }, [publishedProjects.length, publishedNeeds.length]);

  const aboutHeadlineWords =
    'Membangun Ekosistem Etalase Inovasi Siswa, Kurasi Readiness RL1 sampai RL9, dan Kolaborasi Nyata UMKM Banyumas.'.split(
      ' '
    );

  const story = ROLE_STORIES[activeStory] ?? ROLE_STORIES[0];
  const sector = SECTORS[activeSector] ?? SECTORS[0];
  const projectCountDisplay = publishedProjects.length || 6;

  return (
    <div ref={rootRef} className="w-full">
      {/* ===================================================================
          SECTION 0: VELTRO HERO + PARALLAX FLOATING STAT CARDS
         =================================================================== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 sm:pt-14 pb-16 sm:pb-24">
        <div className="mx-auto max-w-4xl text-center space-y-5">
          <h1
            data-vlt-hero-copy=""
            className="text-4xl sm:text-5xl lg:text-[64px] font-medium leading-[1.12] tracking-[-0.035em] text-balance"
          >
            Menghubungkan Inovasi Siswa ke Industri Nyata
          </h1>

          <p
            data-vlt-hero-copy=""
            className="mx-auto max-w-2xl text-base sm:text-lg leading-relaxed text-balance"
            style={{ color: 'var(--ink-secondary)' }}
          >
            Etalase karya lintas jurusan dengan verifikasi Readiness Level RL1 sampai RL9 oleh kurator, Matchmaker 5
            bobot transparan, dan Consent Record pelindung hak cipta.
          </p>

          {/* Veltro Flip-Roll CTA + Trust Proof Row */}
          <div data-vlt-hero-copy="" className="pt-2 flex flex-wrap items-center justify-center gap-6 sm:gap-9">
            <FlipButton
              label="Jelajahi Katalog Karya"
              onClick={() => navigate('catalog')}
              className="btn-primary !min-h-[48px] !px-6 text-sm sm:text-[15px]"
            />

            <button
              type="button"
              onClick={() => navigate('about')}
              className="flex items-center gap-3 text-left cursor-pointer group"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--brand-crimson)' }}>
                    Tata Kelola Terverifikasi
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-base font-semibold tracking-tight">KL-PD-001</span>
                  <span className="text-xs font-mono-code" style={{ color: 'var(--ink-secondary)' }}>
                    ({projectCountDisplay} Karya · {verifiedPartners.length || 4}+ Mitra)
                  </span>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Wide Rounded Hero Photo + Opposing Parallax Overlapping Stat Cards */}
        <div className="relative mt-10 sm:mt-14" data-vlt-hero-wrap="">
          {/* Top-Left Overlapping Stat Card (Calm Warm Paper Matte Card) */}
          <div
            data-vlt-hero-stat=""
            data-vlt-stat-left=""
            className="hidden md:flex flex-col justify-between rounded-2xl p-5 w-52 shadow-xl absolute -top-6 left-4 lg:left-8 z-20 border"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink-primary)',
            }}
          >
            <span className="text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
              Karya Terpublikasi
            </span>
            <div
              className="font-display tabular-nums text-4xl font-medium mt-2 tracking-tight"
              style={{ color: 'var(--ink-primary)' }}
              data-vlt-count={projectCountDisplay}
              data-vlt-suffix="+"
            >
              {projectCountDisplay}+
            </div>
            <span className="text-[11px] mt-1" style={{ color: 'var(--ink-secondary)' }}>
              Lintas {CATEGORIES.length} kategori
            </span>
          </div>

          {/* Main Wide Rounded Hero Photo */}
          <div
            data-vlt-hero-frame=""
            className="relative h-[300px] sm:h-[420px] lg:h-[490px] w-full rounded-2xl overflow-hidden border shadow-xl"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-obsidian)' }}
          >
            <img
              data-vlt-hero-img=""
              src="/assets/folio-horizon-dusk.jpg"
              alt="Lanskap senja Gunung Slamet di kawasan Banyumas, Purwokerto"
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover object-center will-change-transform"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(22, 21, 19, 0.1) 0%, rgba(22, 21, 19, 0.46) 100%)',
              }}
              aria-hidden="true"
            />
            <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 z-10 flex flex-wrap items-center gap-2">
              <span
                className="text-xs font-medium px-3.5 py-1.5 rounded-full backdrop-blur-md border"
                style={{
                  backgroundColor: 'rgba(22, 21, 19, 0.74)',
                  borderColor: 'rgba(245, 243, 238, 0.16)',
                  color: '#f5f3ee',
                }}
              >
                SDG 9 · Industry, Innovation &amp; Infrastructure
              </span>
              <span
                className="text-xs font-medium px-3.5 py-1.5 rounded-full backdrop-blur-md border"
                style={{
                  backgroundColor: 'rgba(22, 21, 19, 0.74)',
                  borderColor: 'rgba(245, 243, 238, 0.16)',
                  color: '#f5f3ee',
                }}
              >
                Kurasi RL1-RL9 &amp; Kolaborasi UMKM
              </span>
            </div>
          </div>

          {/* Bottom-Right Overlapping Stat Card (Calm Warm Charcoal + Crisp Alabaster Ink) */}
          <div
            data-vlt-hero-stat=""
            data-vlt-stat-right=""
            className="hidden md:flex flex-col justify-between rounded-2xl p-5 w-56 shadow-xl absolute -bottom-6 right-4 lg:right-8 z-20 border"
            style={{
              backgroundColor: '#1b1a18',
              borderColor: 'rgba(245, 243, 238, 0.13)',
              color: '#f5f3ee',
            }}
          >
            <span className="text-xs font-medium" style={{ color: '#b5b1a7' }}>
              Skala Kurasi Terbuka
            </span>
            <div
              className="font-display tabular-nums text-4xl font-medium mt-2 tracking-tight"
              style={{ color: '#f5f3ee' }}
              data-vlt-count={9}
              data-vlt-prefix="RL1-"
            >
              RL1-9
            </div>
            <span className="text-[11px] mt-1" style={{ color: '#b5b1a7' }}>
              Self RL terpisah dari Verified RL
            </span>
          </div>

          {/* Compact Mobile Stat Row */}
          <div className="grid grid-cols-2 gap-3 mt-4 md:hidden">
            <div
              className="rounded-xl p-4 border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--ink-primary)',
              }}
            >
              <div className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                Karya Terpublikasi
              </div>
              <div className="font-display tabular-nums text-2xl font-medium mt-1">{projectCountDisplay}+</div>
            </div>
            <div
              className="rounded-xl p-4 border"
              style={{
                backgroundColor: '#1b1a18',
                borderColor: 'rgba(245, 243, 238, 0.12)',
                color: '#f5f3ee',
              }}
            >
              <div className="text-[11px]" style={{ color: '#b5b1a7' }}>
                Skala Kesiapan
              </div>
              <div className="font-display tabular-nums text-2xl font-medium mt-1" style={{ color: '#f5f3ee' }}>
                RL1-9
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          SECTION 1: ABOUT KARYALAB + DOUBLE-ARC PARALLAX + 4 CIRCULAR HALFTONE CARDS
         =================================================================== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-24 space-y-12">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="shrink-0" data-vlt-rise="">
            <span className="vlt-eyebrow">Tentang KaryaLab</span>
          </div>
          <h2
            data-vlt-about-h2=""
            className="text-2xl sm:text-4xl lg:text-[42px] font-medium leading-[1.18] max-w-4xl tracking-[-0.03em]"
          >
            {aboutHeadlineWords.map((word, idx) => (
              <React.Fragment key={`${word}-${idx}`}>
                <span data-vlt-word="">{word}</span>{' '}
              </React.Fragment>
            ))}
          </h2>
        </div>

        <hr style={{ borderColor: 'var(--border-subtle)' }} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center" data-vlt-arc-wrap="">
          {/* Left 4-Col KPI & Overlapping Avatars */}
          <div className="lg:col-span-4 space-y-6" data-vlt-rise="">
            <div className="flex items-end gap-3.5">
              <span
                className="font-display tabular-nums text-5xl sm:text-6xl font-medium leading-none"
                style={{ color: 'var(--brand-crimson)' }}
                data-vlt-count={CATEGORIES.length}
              >
                {CATEGORIES.length}
              </span>
              <span
                className="text-xs font-medium leading-snug pb-1"
                style={{ color: 'var(--ink-secondary)' }}
              >
                Kategori Lintas
                <br />
                Disiplin &amp; Jurusan
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center -space-x-2.5 shrink-0">
                {[
                  '/assets/projects/stoktani-sawangan.jpg',
                  '/assets/projects/antrikantin-panjaitan.jpg',
                  '/assets/projects/etalase-kriya-banyumas.jpg',
                ].map((src) => (
                  <img
                    key={src}
                    src={src}
                    alt=""
                    loading="lazy"
                    className="w-10 h-10 shrink-0 rounded-full object-cover border-2"
                    style={{ borderColor: 'var(--bg-canvas)' }}
                  />
                ))}
              </div>
              <p className="text-sm leading-snug min-w-0" style={{ color: 'var(--ink-secondary)' }}>
                Terhubung ke <strong style={{ color: 'var(--ink-primary)' }}>{verifiedPartners.length || 4}+ mitra UMKM</strong>{' '}
                dan {publishedNeeds.length || 4} kebutuhan nyata aktif.
              </p>
            </div>
          </div>

          {/* Right 8-Col Veltro Circular + Crescent Photo Pair & Mission */}
          <div className="lg:col-span-8 flex flex-col sm:flex-row items-center gap-7">
            <div className="flex items-center gap-2 shrink-0">
              <div
                data-vlt-arc-main=""
                className="w-44 h-44 sm:w-52 sm:h-52 rounded-full overflow-hidden border shadow-md will-change-transform"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <img
                  src="/assets/projects/sirekap-gula-semut.jpg"
                  alt="Aktivitas pengolahan gula kelapa UMKM Banyumas"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div
                data-vlt-arc-side=""
                className="hidden sm:block w-14 h-44 sm:h-52 rounded-r-full overflow-hidden border opacity-90 will-change-transform"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <img
                  src="/assets/projects/jaringaman-audit-wifi.jpg"
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            <div className="space-y-4" data-vlt-rise="">
              <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                KaryaLab mengubah tugas akhir dan prototipe pelajar menjadi katalog solusi yang dapat diverifikasi,
                dicocokkan secara adil dengan kebutuhan UMKM lokal, dan dikolaborasikan tanpa mengorbankan hak cipta
                maupun privasi siswa.
              </p>
              <div className="flex flex-wrap gap-3">
                <FlipButton label="Uji Matchmaker 5 Bobot" onClick={() => navigate('matchmaker')} />
                <button type="button" onClick={() => navigate('about')} className="btn-secondary text-sm">
                  Pelajari Rubrik RL1-9
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Veltro 4 Circular Outlined Feature Cards with Crisp Fine-Line Icons & Halftone Dot Rim */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 pt-4">
          {ABOUT_PILLARS.map((pillar) => (
            <div key={pillar.icon} className="vlt-circle-card gap-4" data-vlt-rise="">
              <span className="inline-flex items-center justify-center" style={{ color: 'var(--ink-primary)' }}>
                <PillarIcon id={pillar.icon} />
              </span>
              <h3 className="text-[15px] sm:text-[18px] lg:text-[20px] font-medium leading-[1.3] tracking-[-0.02em]">
                <span className="block">{pillar.line1}</span>
                <span className="block">{pillar.line2}</span>
              </h3>
            </div>
          ))}
        </div>
      </section>

      {/* ===================================================================
          SECTION 2: WARM CHARCOAL BAND — 8 ELEVATED MATTE GRAPHITE MODULE CARDS
         =================================================================== */}
      <section className="vlt-dark-band py-20 sm:py-28">
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6" data-vlt-rise="">
            <div className="space-y-3 max-w-2xl">
              <span className="vlt-eyebrow-dark">Kategori &amp; Modul</span>
              <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-medium leading-[1.14]">
                Tujuh Kategori Karya &amp; Modul Tata Kelola
              </h2>
              <p className="text-sm sm:text-base" style={{ color: 'var(--ink-dark-secondary)' }}>
                Setiap disiplin ilmu dinilai memakai standar bukti yang adil tanpa memaksakan kode sumber untuk semua
                jurusan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('catalog')}
              className="vlt-arrow-link inline-flex items-center gap-1.5 text-sm font-semibold hover:opacity-85 cursor-pointer shrink-0"
              style={{ color: 'var(--accent-on-dark)' }}
            >
              <span>Lihat Semua Karya</span>
              <span className="vlt-arrow" aria-hidden="true">&#8599;</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {MODULE_CARDS.map((card) => (
              <article
                key={card.title}
                data-vlt-rise=""
                className="vlt-tri-card vlt-dark-card p-6 flex flex-col justify-between gap-6"
              >
                {/* Unified Subtle Diagonal Top-Right Corner Triangle with Fine-Line Icon */}
                <div className="vlt-corner-tri" aria-hidden="true">
                  <span className="vlt-corner-icon">
                    <CornerIcon id={card.icon} />
                  </span>
                </div>

                <div className="space-y-3 pr-10">
                  <h3 className="text-lg font-medium leading-snug">{card.title}</h3>
                  <p className="text-xs sm:text-[13.5px] leading-relaxed" style={{ color: 'var(--ink-dark-secondary)' }}>
                    {card.desc}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(card.dest)}
                  className="vlt-arrow-link inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer w-fit hover:underline"
                  style={{ color: 'var(--accent-on-dark)' }}
                >
                  <span>Jelajahi Modul</span>
                  <span className="vlt-arrow" aria-hidden="true">&#8599;</span>
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================
          SECTION 3: ASYMMETRIC STAGGERED PORTFOLIO MOTION GRID (6 REAL PHOTOS!)
         =================================================================== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 sm:py-28 space-y-12 overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6" data-vlt-rise="">
          <div className="space-y-3 max-w-2xl">
            <span className="vlt-eyebrow">Etalase Karya</span>
            <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-medium leading-[1.14]">
              Karya Nyata Siswa yang Memicu Inovasi Lokal
            </h2>
            <p className="text-sm sm:text-base" style={{ color: 'var(--ink-secondary)' }}>
              Enam karya terpublikasi lengkap dengan foto dokumentasi, bukti Readiness Level, dan rincian teknologi.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('catalog')}
            className="vlt-arrow-link inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer shrink-0 hover:underline"
            style={{ color: 'var(--brand-crimson)' }}
          >
            <span>Lihat Semua ({publishedProjects.length})</span>
            <span className="vlt-arrow" aria-hidden="true">&#8599;</span>
          </button>
        </div>

        {/* Veltro Iconic Alternating Wide/Narrow Staggered Rows with Opposing Parallax */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-x-8 gap-y-14 items-start">
          {publishedProjects.slice(0, 6).map((project, idx) => {
            const photo = getProjectPhoto(project.slug, project.categoryId);
            const cat = getCategoryById(project.categoryId);
            const isWide = idx === 0 || idx === 3 || idx === 4;
            const colClass = isWide ? 'md:col-span-7' : 'md:col-span-5 md:mt-10';
            const heightClass = isWide ? 'h-64 sm:h-80' : 'h-60 sm:h-72';

            return (
              <article
                key={project.id}
                data-vlt-port-card={isWide ? 'wide' : 'narrow'}
                className={`group space-y-4 will-change-transform ${colClass}`}
              >
                <button
                  type="button"
                  data-vlt-port-img=""
                  onClick={() => navigate('project_detail', { projectId: project.id })}
                  aria-label={`Buka detail karya ${project.title}`}
                  className={`relative block w-full ${heightClass} rounded-2xl overflow-hidden border cursor-pointer text-left`}
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
                >
                  <img
                    src={photo.src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                  />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(12, 16, 24, 0.04) 45%, rgba(12, 16, 24, 0.62) 100%)',
                    }}
                    aria-hidden="true"
                  />

                  {/* Subtle Matte Charcoal Floating Arrow Badge Top-Right */}
                  <span
                    className="vlt-port-arrow absolute top-3.5 right-3.5 w-10 h-10 rounded-full inline-flex items-center justify-center text-base font-bold shadow-md transition-all duration-300 group-hover:scale-110 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  >
                    &#8599;
                  </span>

                  <span
                    className="pointer-events-none absolute bottom-3.5 left-3.5 font-mono-code text-[11px] px-2.5 py-1 rounded-full backdrop-blur-sm border"
                    style={{
                      backgroundColor: 'rgba(22, 21, 19, 0.76)',
                      borderColor: 'rgba(245, 243, 238, 0.16)',
                      color: '#f5f3ee',
                    }}
                  >
                    {project.verifiedReadinessLevel ? `Verified RL${project.verifiedReadinessLevel}` : `Self RL${project.selfReadinessLevel}`} · {project.major}
                  </span>
                </button>

                <div className="space-y-2.5">
                  <h3 className="text-xl sm:text-2xl font-medium leading-snug">
                    <button
                      type="button"
                      onClick={() => navigate('project_detail', { projectId: project.id })}
                      className="text-left hover:underline cursor-pointer"
                    >
                      {project.title}
                    </button>
                  </h3>
                  <p className="text-sm leading-relaxed line-clamp-2" style={{ color: 'var(--ink-secondary)' }}>
                    {project.tagline}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="folio-pill-blue text-[11px] font-medium px-2.5 py-0.5 rounded-full">
                      {cat.name.split(' & ')[0]}
                    </span>
                    {project.technologies.slice(0, 3).map((tech) => (
                      <span
                        key={tech}
                        className="text-[11px] font-mono-code px-2.5 py-0.5 rounded-full border"
                        style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ===================================================================
          SECTION 4: SOFT ICE-BLUE BAND — VELTRO STICKY STACKING SOLUTIONS STEPS
         =================================================================== */}
      <section className="vlt-soft-band py-20 sm:py-28">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-3" data-vlt-rise="">
            <span className="vlt-eyebrow">Alur Solusi</span>
            <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-medium leading-[1.14]">
              Bagaimana Karya Siswa Mengubah Tantangan Bisnis Menjadi Solusi Nyata
            </h2>
            <p className="text-sm sm:text-base" style={{ color: 'var(--ink-secondary)' }}>
              Empat tahap tata kelola terukur dari validasi identitas hingga Consent Record sah.
            </p>
          </div>

          <div className="relative space-y-6">
            {PROCESS_STEPS.map((step, i) => (
              <div
                key={step.num}
                data-vlt-step-card=""
                className="sticky top-24 grid grid-cols-1 md:grid-cols-12 gap-4 items-start origin-top will-change-transform"
              >
                {/* Timeline Step Marker */}
                <div className="hidden md:flex md:col-span-2 items-center gap-3 pt-6">
                  <span
                    className="w-9 h-9 rounded-full text-xs font-mono-code font-bold inline-flex items-center justify-center border shadow-xs"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--brand-crimson)',
                    }}
                  >
                    {i + 1}/4
                  </span>
                  <span className="h-px flex-1" style={{ backgroundColor: 'var(--border-strong)' }} />
                </div>

                {/* Cohesive Architectural Paper-Stone Card with Unified Terracotta Corner Triangle */}
                <article
                  className="md:col-span-10 vlt-tri-card p-6 sm:p-8 border shadow-sm space-y-4"
                  style={{
                    backgroundColor: step.bg,
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="vlt-corner-tri" style={{ backgroundColor: 'var(--step-tri)', color: 'var(--brand-crimson)' }} aria-hidden="true">
                    <span className="vlt-corner-icon">
                      <CornerIcon id={step.icon} />
                    </span>
                  </div>

                  <div className="space-y-2 pr-12">
                    <span className="text-xs font-semibold md:hidden" style={{ color: 'var(--brand-crimson)' }}>
                      Tahap {i + 1}/4
                    </span>
                    <h3 className="text-xl sm:text-2xl font-medium">{step.title}</h3>
                    <p className="text-sm sm:text-base leading-relaxed max-w-2xl" style={{ color: 'var(--ink-secondary)' }}>
                      {step.desc}
                    </p>
                  </div>

                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {step.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2.5 text-xs sm:text-sm">
                        <span
                          className="w-5 h-5 rounded-full inline-flex items-center justify-center shrink-0 mt-0.5"
                          style={{ backgroundColor: 'var(--brand-crimson-soft)', color: 'var(--brand-crimson)' }}
                        >
                          <CheckIcon className="w-3 h-3" />
                        </span>
                        <span style={{ color: 'var(--ink-primary)' }}>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================
          SECTION 5: ROLE STORIES + ECOSYSTEM MARQUEE + DIAGONAL-ARC CTA BANNER
         =================================================================== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 sm:py-28 space-y-20">
        {/* Featured Perspective Card (Veltro Testimonial Pattern with Auto-Rotate) */}
        <div
          className="space-y-10"
          onMouseEnter={() => setStoryPaused(true)}
          onMouseLeave={() => setStoryPaused(false)}
          onFocus={() => setStoryPaused(true)}
          onBlur={() => setStoryPaused(false)}
        >
          <div className="space-y-3 max-w-2xl" data-vlt-rise="">
            <span className="vlt-eyebrow">Perspektif Ekosistem</span>
            <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-medium leading-[1.14]">
              Manfaat Nyata bagi Setiap Peran di KaryaLab
            </h2>
          </div>

          <article className="vlt-tri-card surface-card p-6 sm:p-10 space-y-5 relative" data-vlt-rise="">
            <div
              className="vlt-corner-tri"
              style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--brand-crimson)' }}
              aria-hidden="true"
            >
              <span className="vlt-corner-icon">
                <ShieldCheckIcon className="w-4 h-4" />
              </span>
            </div>

            <div className="text-xs font-semibold tracking-tight" style={{ color: 'var(--brand-crimson)' }}>
              Skenario Peran Terverifikasi
            </div>

            <div key={activeStory} className="space-y-4 enter-gentle">
              <h3 className="text-xl sm:text-2xl font-medium">{story.heading}</h3>

              <blockquote className="text-base sm:text-lg leading-relaxed max-w-3xl" style={{ color: 'var(--ink-secondary)' }}>
                &ldquo;{story.quote}&rdquo;
              </blockquote>

              <div className="pt-2 flex items-center justify-between flex-wrap gap-4">
                <div>
                  <div className="text-sm font-bold">{story.author}</div>
                  <div className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                    {story.role}
                  </div>
                </div>
                <span
                  className="pointer-events-none select-none text-7xl leading-none opacity-10"
                  style={{ fontFamily: 'var(--font-serif)' }}
                  aria-hidden="true"
                >
                  &rdquo;
                </span>
              </div>
            </div>
          </article>

          {/* Clickable Portrait Switcher + Pagination Dots */}
          <div className="flex flex-col items-center gap-5">
            <div className="flex flex-wrap items-center justify-center gap-3.5">
              {ROLE_STORIES.map((item, k) => {
                const isSel = k === activeStory;
                return (
                  <button
                    key={item.author}
                    type="button"
                    onClick={() => setActiveStory(k)}
                    aria-pressed={isSel}
                    className={`flex items-center gap-2.5 pr-3.5 pl-1.5 py-1.5 rounded-full border cursor-pointer transition-all ${
                      isSel ? 'shadow-md scale-[1.02]' : 'opacity-65 hover:opacity-100'
                    }`}
                    style={{
                      backgroundColor: isSel ? 'var(--brand-crimson-soft)' : 'var(--bg-surface)',
                      borderColor: isSel ? 'var(--brand-crimson)' : 'var(--border-subtle)',
                    }}
                  >
                    <img src={item.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                    <span className="text-xs font-semibold">{item.author.replace('Skenario ', '')}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2" role="tablist" aria-label="Pilih skenario peran">
              {ROLE_STORIES.map((item, k) => (
                <button
                  key={item.heading}
                  type="button"
                  role="tab"
                  aria-selected={k === activeStory}
                  aria-label={`Tampilkan ${item.author}`}
                  onClick={() => setActiveStory(k)}
                  className="h-[3px] rounded-xs transition-all cursor-pointer"
                  style={{
                    width: k === activeStory ? '30px' : '14px',
                    backgroundColor: k === activeStory ? 'var(--brand-crimson)' : 'var(--border-strong)',
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Veltro Hairline + Centered Pill + Ecosystem Marquee */}
        <div className="space-y-8">
          <div className="relative flex items-center justify-center">
            <div className="absolute inset-x-0 h-px" style={{ backgroundColor: 'var(--border-subtle)' }} />
            <span
              className="relative z-10 px-4 py-1.5 rounded-full text-xs font-medium border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--ink-secondary)',
              }}
            >
              Ekosistem Jurusan &amp; Mitra UMKM Banyumas
            </span>
          </div>

          <div className="vlt-marquee-wrap vlt-marquee-mask overflow-hidden py-2">
            <div className="vlt-marquee-track gap-12">
              {[...ECOSYSTEM_ITEMS, ...ECOSYSTEM_ITEMS].map((item, i) => (
                <span
                  key={`${item}-${i}`}
                  className="text-sm sm:text-base font-semibold whitespace-nowrap opacity-70 hover:opacity-100 transition-opacity"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Mid-Page Warm Charcoal CTA Banner with Diagonal Arc Clipped Photo */}
        <div
          className="vlt-dark-band rounded-2xl overflow-hidden border shadow-xl"
          style={{ borderColor: 'var(--border-dark-card)' }}
          data-vlt-rise=""
        >
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 flex flex-col justify-center gap-6">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-medium leading-tight max-w-lg">
                Bangun Kemitraan Inovasi yang Berkelanjutan Melampaui Tugas Akhir
              </h2>
              <p className="text-sm sm:text-base max-w-md" style={{ color: 'var(--ink-dark-secondary)' }}>
                Cocokkan tantangan operasional UMKM Anda dengan karya terkurasi RL1 sampai RL9 secara transparan.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <FlipButton
                  label="Buka Matchmaker Sekarang"
                  onClick={() => navigate('matchmaker')}
                  className="btn-on-dark text-sm"
                />
                <button
                  type="button"
                  onClick={() => navigate('register')}
                  className="inline-flex items-center justify-center min-h-[42px] px-5 rounded-full border text-sm font-medium hover:bg-white/10 cursor-pointer"
                  style={{ borderColor: 'rgba(245, 243, 238, 0.24)', color: '#f5f3ee' }}
                >
                  Daftar Mitra / Siswa
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-[320px] overflow-hidden">
              <img
                data-vlt-cta-img=""
                src="/assets/about-workspace.jpg"
                alt="Lanskap pegunungan berkabut cakrawala inovasi"
                loading="lazy"
                className="h-full w-full object-cover vlt-cta-arc will-change-transform"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          SECTION 6: WARM CHARCOAL BAND — ELEVATED GRAPHITE KEBUTUHAN MITRA CARDS
         =================================================================== */}
      <section className="vlt-dark-band py-20 sm:py-28">
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6" data-vlt-rise="">
            <div className="space-y-3 max-w-2xl">
              <span className="vlt-eyebrow-dark">Kebutuhan Mitra</span>
              <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-medium leading-[1.14]">
                Tantangan Nyata UMKM Siap Dicocokkan
              </h2>
              <p className="text-sm sm:text-base" style={{ color: 'var(--ink-dark-secondary)' }}>
                Kebutuhan operasional terverifikasi yang diajukan mitra lokal Banyumas untuk uji coba bersama siswa.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('needs')}
              className="vlt-arrow-link inline-flex items-center gap-1.5 text-sm font-semibold hover:opacity-85 cursor-pointer shrink-0"
              style={{ color: 'var(--accent-on-dark)' }}
            >
              <span>Semua Kebutuhan ({publishedNeeds.length})</span>
              <span className="vlt-arrow" aria-hidden="true">&#8599;</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {publishedNeeds.slice(0, 3).map((need) => {
              const photo = getNeedPhoto(need.title, need.categoryId);
              const cat = getCategoryById(need.categoryId);
              return (
                <article
                  key={need.id}
                  data-vlt-rise=""
                  className="group vlt-dark-card rounded-2xl p-5 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div
                      className="relative h-44 rounded-xl overflow-hidden border"
                      style={{ borderColor: 'rgba(245, 243, 238, 0.09)' }}
                    >
                      <img
                        src={photo.src}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                      />
                      <span
                        className="absolute top-3 left-3 font-mono-code text-[11px] font-medium px-2.5 py-1 rounded-full backdrop-blur-md border"
                        style={{
                          backgroundColor: 'rgba(22, 21, 19, 0.78)',
                          borderColor: 'rgba(245, 243, 238, 0.16)',
                          color: '#f5f3ee',
                        }}
                      >
                        {cat.name.split(' & ')[0]}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-lg font-medium leading-snug">{need.title}</h3>
                      <p className="text-xs sm:text-[13px] leading-relaxed line-clamp-3" style={{ color: 'var(--ink-dark-secondary)' }}>
                        {need.problemStatement}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {/* Subtle 2-Column KPI Strip with Warm Hairline Divider */}
                    <div
                      className="grid grid-cols-2 pt-4 border-t"
                      style={{ borderColor: 'rgba(245, 243, 238, 0.1)' }}
                    >
                      <div className="pr-3 border-r" style={{ borderColor: 'rgba(245, 243, 238, 0.1)' }}>
                        <div
                          className="font-mono-code text-xl font-medium"
                          style={{ color: 'var(--ink-dark-primary)' }}
                          data-vlt-count={need.minReadinessLevel}
                          data-vlt-prefix="RL"
                          data-vlt-suffix="+"
                        >
                          RL{need.minReadinessLevel}+
                        </div>
                        <div className="text-[11px]" style={{ color: 'var(--ink-dark-faint)' }}>
                          Readiness Minimum
                        </div>
                      </div>
                      <div className="pl-4">
                        <div className="font-mono-code text-xl font-medium" style={{ color: 'var(--sage-on-dark)' }}>
                          {need.priority}
                        </div>
                        <div className="text-[11px]" style={{ color: 'var(--ink-dark-faint)' }}>
                          Prioritas Mitra
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate('matchmaker', { needId: need.id })}
                      className="vlt-arrow-link inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer hover:underline"
                      style={{ color: 'var(--accent-on-dark)' }}
                    >
                      <span>Cocokkan di Matchmaker</span>
                      <span className="vlt-arrow" aria-hidden="true">&#8599;</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================================================================
          SECTION 7: INTERACTIVE 2-COLUMN SECTOR PHOTO SWITCHER (VELTRO SECTORS)
         =================================================================== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 sm:py-28 space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-3" data-vlt-rise="">
          <span className="vlt-eyebrow">Sektor Lokal</span>
          <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-medium leading-[1.14]">
            Kolaborasi Nyata Lintas Sektor di Banyumas
          </h2>
          <p className="text-sm sm:text-base" style={{ color: 'var(--ink-secondary)' }}>
            Pilih sektor di kanan untuk melihat konteks dokumentasi nyata mitra lokal.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Dynamic Photo Panel with Smooth Zoom Crossfade */}
          <div className="lg:col-span-6" data-vlt-rise="">
            <div
              className="relative h-72 sm:h-[420px] rounded-2xl overflow-hidden border shadow-md"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
            >
              <img
                key={sector.photo}
                src={sector.photo}
                alt={sector.name}
                loading="lazy"
                className="h-full w-full object-cover vlt-photo-swap"
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(12, 16, 24, 0.04) 45%, rgba(12, 16, 24, 0.72) 100%)',
                }}
                aria-hidden="true"
              />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2 text-white">
                <span className="font-mono-code text-xs px-3 py-1 rounded-full bg-black/60 backdrop-blur-sm border border-white/15">
                  {sector.tag}
                </span>
                <button
                  type="button"
                  onClick={() => navigate('partners')}
                  className="vlt-arrow-link text-xs font-semibold underline underline-offset-4 cursor-pointer inline-flex items-center gap-1"
                >
                  <span>Direktori Mitra</span>
                  <span className="vlt-arrow" aria-hidden="true">&#8599;</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Interactive Sector List */}
          <div className="lg:col-span-6 divide-y" style={{ borderColor: 'var(--border-subtle)' }} data-vlt-rise="">
            {SECTORS.map((item, idx) => {
              const isSel = idx === activeSector;
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => setActiveSector(idx)}
                  onMouseEnter={() => setActiveSector(idx)}
                  aria-current={isSel ? 'true' : undefined}
                  className="w-full text-left py-5 px-3.5 rounded-xl cursor-pointer transition-all"
                  style={{
                    backgroundColor: isSel ? 'var(--brand-crimson-soft)' : 'transparent',
                    transform: isSel ? 'translateX(4px)' : 'none',
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3
                      className="text-lg font-medium"
                      style={{ color: isSel ? 'var(--brand-crimson)' : 'var(--ink-primary)' }}
                    >
                      {item.name}
                    </h3>
                    <span
                      className="font-mono-code text-xs"
                      style={{ color: isSel ? 'var(--brand-crimson)' : 'var(--ink-faint)' }}
                    >
                      0{idx + 1}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm mt-1.5 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {item.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================================================================
          SECTION 8: SOFT ICE-BLUE BAND — VELTRO 12-COL QUICK MATCHMAKER & ACCESS
         =================================================================== */}
      <section className="vlt-soft-band py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="space-y-3 max-w-2xl" data-vlt-rise="">
            <span className="vlt-eyebrow">Mulai Eksplorasi</span>
            <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-medium leading-[1.14]">
              Siap Mencocokkan Karya atau Mendaftar di KaryaLab?
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left 5-Col Vertical Connected Quick-Action Steps */}
            <div className="lg:col-span-5 space-y-4">
              {[
                {
                  num: '01',
                  title: 'Registrasi Siswa & Tim',
                  desc: 'Ajukan karya individu maupun tim permanen/fleksibel untuk dikurasi RL1-RL9.',
                  cta: 'Daftar sebagai Siswa',
                  dest: 'register' as const,
                },
                {
                  num: '02',
                  title: 'Verifikasi Organisasi Mitra',
                  desc: 'Daftar sebagai UMKM atau industri lokal untuk menerbitkan kebutuhan & ajukan kolaborasi.',
                  cta: 'Lihat Direktori Mitra',
                  dest: 'partners' as const,
                },
                {
                  num: '03',
                  title: 'Pelajari Rubrik & Hak Karya',
                  desc: 'Baca detail pemisahan 6 peran, rubrik RL1 sampai RL9, dan mekanisme Consent Record.',
                  cta: 'Buka Tata Kelola',
                  dest: 'about' as const,
                },
              ].map((block) => (
                <div key={block.title} data-vlt-rise="" className="surface-card p-5 flex items-start gap-4">
                  <span
                    className="w-12 h-12 rounded-xl inline-flex items-center justify-center shrink-0 font-mono-code text-sm font-bold"
                    style={{
                      backgroundColor: 'var(--brand-crimson-soft)',
                      color: 'var(--brand-crimson)',
                    }}
                  >
                    {block.num}
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-medium">{block.title}</h3>
                    <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                      {block.desc}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate(block.dest)}
                      className="vlt-arrow-link text-xs font-semibold hover:underline cursor-pointer pt-0.5 inline-flex items-center gap-1"
                      style={{ color: 'var(--brand-crimson)' }}
                    >
                      <span>{block.cta}</span>
                      <span className="vlt-arrow" aria-hidden="true">&#8599;</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Right 7-Col White Rounded Interactive Matchmaker Preview Card */}
            <div data-vlt-rise="" className="lg:col-span-7 surface-card p-6 sm:p-10 space-y-6 shadow-md">
              <div className="space-y-1">
                <span className="text-xs font-semibold tracking-tight" style={{ color: 'var(--brand-crimson)' }}>
                  Pratinjau Matchmaker 5 Bobot
                </span>
                <h3 className="text-xl sm:text-2xl font-medium">Pilih Kebutuhan Mitra untuk Mulai Mencocokkan</h3>
                <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                  Skor dihitung secara transparan memakai lima bobot evaluasi terbuka berikut.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {publishedNeeds.slice(0, 4).map((need) => {
                  const isSel = activeNeed?.id === need.id;
                  return (
                    <button
                      key={need.id}
                      type="button"
                      onClick={() => setSelectedNeedId(need.id)}
                      aria-pressed={isSel}
                      className="text-left p-3.5 rounded-xl border cursor-pointer space-y-1 transition-all"
                      style={{
                        backgroundColor: isSel ? 'var(--brand-crimson-soft)' : 'var(--bg-elevated)',
                        borderColor: isSel ? 'var(--brand-crimson)' : 'var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-code">
                        <span style={{ color: 'var(--brand-crimson)' }}>{getCategoryById(need.categoryId).name.split(' & ')[0]}</span>
                        <span style={{ color: 'var(--ink-secondary)' }}>Min. RL{need.minReadinessLevel}</span>
                      </div>
                      <div className="text-sm font-bold leading-snug line-clamp-2">{need.title}</div>
                      <div className="text-xs truncate" style={{ color: 'var(--ink-secondary)' }}>
                        {need.partnerName}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 5 Transparent Weights Strip */}
              <div className="grid grid-cols-5 gap-2 pt-2">
                {[
                  ['Masalah', DEFAULT_MATCH_WEIGHTS.problemFit],
                  ['Fitur', DEFAULT_MATCH_WEIGHTS.featureFit],
                  ['Tech', DEFAULT_MATCH_WEIGHTS.technologyFit],
                  ['RL', DEFAULT_MATCH_WEIGHTS.readinessFit],
                  ['Target', DEFAULT_MATCH_WEIGHTS.targetUserFit],
                ].map(([label, weight]) => (
                  <div
                    key={label as string}
                    className="rounded-xl p-2.5 text-center border"
                    style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="font-mono-code text-base font-bold" style={{ color: 'var(--brand-crimson)' }}>
                      {weight}%
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      {label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <FlipButton
                  label="Hitung Kecocokan di Matchmaker"
                  onClick={() => navigate('matchmaker', { needId: activeNeed?.id })}
                />
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="btn-secondary text-sm"
                >
                  Masuk ke Ruang Kerja
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
