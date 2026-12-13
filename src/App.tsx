import React, { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { KaryaLabProvider, useKaryaLab } from './store/KaryaLabContext';
import { KaryaLabMark, Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { NeedsPage, PartnersPage } from './pages/NeedsAndPartnersPage';
import { MatchmakerPage } from './pages/MatchmakerPage';
import { AboutPage, RegisterPage } from './pages/AboutAndRegisterPage';
import { StudentWorkspace } from './pages/workspaces/StudentWorkspace';
import { PartnerWorkspace } from './pages/workspaces/PartnerWorkspace';
import { CuratorWorkspace, SchoolVerifierWorkspace } from './pages/workspaces/VerifierAndCuratorWorkspace';
import { AdminWorkspace } from './pages/workspaces/AdminWorkspace';

const AppContent: React.FC = () => {
  const { route, role, selectedProjectId, setRole, navigate, resetDemoData } = useKaryaLab();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.15,
      anchors: true,
    });
    lenisRef.current = lenis;
    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [route, selectedProjectId]);

  const renderPage = () => {
    switch (route) {
      case 'home':
        return <HomePage />;
      case 'catalog':
        return <CatalogPage />;
      case 'project_detail':
        return <ProjectDetailPage />;
      case 'needs':
        return <NeedsPage />;
      case 'partners':
        return <PartnersPage />;
      case 'matchmaker':
        return <MatchmakerPage />;
      case 'about':
        return <AboutPage />;
      case 'register':
        return <RegisterPage />;
      case 'workspace':
        if (role === 'student') return <StudentWorkspace />;
        if (role === 'partner') return <PartnerWorkspace />;
        if (role === 'school_verifier') return <SchoolVerifierWorkspace />;
        if (role === 'curator') return <CuratorWorkspace />;
        if (role === 'admin') return <AdminWorkspace />;
        return <RegisterPage />;
      default:
        return <HomePage />;
    }
  };

  const isFullBleed = route === 'home';

  return (
    <div className="min-h-dvh flex flex-col">
      <a href="#main-content" className="skip-link">
        Loncat ke konten utama
      </a>

      <Navbar />

      <main
        id="main-content"
        className={isFullBleed ? 'flex-1 w-full' : 'flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 pb-16'}
      >
        {renderPage()}
      </main>

      {/* Rounded Floating Footer Card bergaya Folio */}
      <footer className="mt-auto w-full px-4 sm:px-6 lg:px-8 pb-8 pt-6">
        <div
          className="mx-auto max-w-7xl rounded-3xl border p-8 sm:p-10 lg:p-12"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Kolom Brand Kiri */}
            <div className="lg:col-span-4 space-y-5">
              <button
                type="button"
                onClick={() => navigate('home')}
                className="flex items-center gap-2.5 cursor-pointer"
                style={{ color: 'var(--ink-primary)' }}
              >
                <KaryaLabMark className="w-6 h-6" />
                <span className="text-base font-semibold tracking-[-0.02em]">KaryaLab</span>
              </button>

              <p className="text-sm leading-relaxed max-w-sm" style={{ color: 'var(--ink-secondary)' }}>
                Platform etalase inovasi siswa SMK Telkom Purwokerto untuk SDG 9: Industry, Innovation, and
                Infrastructure. Menghubungkan karya terverifikasi RL1 sampai RL9 dengan kebutuhan UMKM dan industri
                Banyumas.
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-mono-code"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--ink-primary)',
                  }}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  KL-PD-001 · MySQL 9 Live
                </span>
              </div>

              <div className="pt-1 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={resetDemoData}
                  className="btn-secondary !min-h-[36px] !py-1.5 !px-3.5 text-xs"
                  title="Kembalikan data simulasi ke kondisi awal"
                >
                  Reset Data Demo
                </button>
              </div>
            </div>

            {/* 4 Kolom Tautan Kanan */}
            <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-sm">
              <div className="space-y-3">
                <p className="font-medium text-xs uppercase tracking-[0.08em]" style={{ color: 'var(--ink-primary)' }}>
                  Platform
                </p>
                <ul className="space-y-2.5" style={{ color: 'var(--ink-secondary)' }}>
                  <li>
                    <button type="button" onClick={() => navigate('catalog')} className="hover:underline cursor-pointer">
                      Katalog Karya
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => navigate('needs')} className="hover:underline cursor-pointer">
                      Kebutuhan Mitra
                    </button>
                  </li>
                  <li className="flex items-center gap-2">
                    <button type="button" onClick={() => navigate('matchmaker')} className="hover:underline cursor-pointer">
                      Matchmaker
                    </button>
                    <span className="folio-pill-blue text-[10px] font-medium px-1.5 py-0.5 rounded-full">Aturan</span>
                  </li>
                  <li>
                    <button type="button" onClick={() => navigate('partners')} className="hover:underline cursor-pointer">
                      Direktori Mitra
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <p className="font-medium text-xs uppercase tracking-[0.08em]" style={{ color: 'var(--ink-primary)' }}>
                  Ruang Peran
                </p>
                <ul className="space-y-2.5" style={{ color: 'var(--ink-secondary)' }}>
                  <li>
                    <button type="button" onClick={() => setRole('student')} className="hover:underline cursor-pointer">
                      Ruang Siswa
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setRole('partner')} className="hover:underline cursor-pointer">
                      Ruang Mitra UMKM
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setRole('school_verifier')} className="hover:underline cursor-pointer">
                      School Verifier
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setRole('curator')} className="hover:underline cursor-pointer">
                      Kurator RL1-9
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setRole('admin')} className="hover:underline cursor-pointer">
                      Platform Admin
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <p className="font-medium text-xs uppercase tracking-[0.08em]" style={{ color: 'var(--ink-primary)' }}>
                  Ekosistem
                </p>
                <ul className="space-y-2.5" style={{ color: 'var(--ink-secondary)' }}>
                  <li>
                    <button type="button" onClick={() => navigate('catalog')} className="hover:underline cursor-pointer">
                      Software & Aplikasi
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => navigate('catalog')} className="hover:underline cursor-pointer">
                      Cybersecurity & Lab
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => navigate('catalog')} className="hover:underline cursor-pointer">
                      IoT & Rekayasa
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => navigate('catalog')} className="hover:underline cursor-pointer">
                      Multimedia & Desain
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => navigate('catalog')} className="hover:underline cursor-pointer">
                      Bisnis Digital UMKM
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <p className="font-medium text-xs uppercase tracking-[0.08em]" style={{ color: 'var(--ink-primary)' }}>
                  Tata Kelola
                </p>
                <ul className="space-y-2.5" style={{ color: 'var(--ink-secondary)' }}>
                  <li>
                    <button type="button" onClick={() => navigate('about')} className="hover:underline cursor-pointer">
                      Rubrik RL1 sampai RL9
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => navigate('about')} className="hover:underline cursor-pointer">
                      Kebijakan Hak Karya
                    </button>
                  </li>
                  <li className="flex items-center gap-2">
                    <button type="button" onClick={() => navigate('about')} className="hover:underline cursor-pointer">
                      Consent Record
                    </button>
                    <span className="folio-pill-emerald text-[10px] font-medium px-1.5 py-0.5 rounded-full">Aktif</span>
                  </li>
                  <li>
                    <button type="button" onClick={() => navigate('register')} className="hover:underline cursor-pointer">
                      Registrasi Akun
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div
            className="mt-10 pt-6 border-t flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}
          >
            <p>
              SMK Telkom Purwokerto · Dokumen Perencanaan KL-PD-001. Data siswa dan mitra bertanda Demo/Contoh adalah
              simulasi tanpa PII nyata.
            </p>
            <p className="font-mono-code shrink-0">Hak cipta karya tetap pada pencipta.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export const App: React.FC = () => (
  <KaryaLabProvider>
    <AppContent />
  </KaryaLabProvider>
);

export default App;
