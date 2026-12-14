import React, { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AuthProvider } from './auth/AuthContext';
import { KaryaLabProvider, useKaryaLab } from './store/KaryaLabContext';
import { KaryaLabMark, Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { NeedsPage, PartnersPage } from './pages/NeedsAndPartnersPage';
import { MatchmakerPage } from './pages/MatchmakerPage';
import { AboutPage, RegisterPage } from './pages/AboutAndRegisterPage';
import { LoginPage } from './pages/LoginPage';
import { StudentWorkspace } from './pages/workspaces/StudentWorkspace';
import { PartnerWorkspace } from './pages/workspaces/PartnerWorkspace';
import { CuratorWorkspace, SchoolVerifierWorkspace } from './pages/workspaces/VerifierAndCuratorWorkspace';
import { AdminWorkspace } from './pages/workspaces/AdminWorkspace';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const AppContent: React.FC = () => {
  const { route, role, selectedProjectId, navigate } = useKaryaLab();
  const lenisRef = useRef<Lenis | null>(null);
  const footWordRef = useRef<HTMLSpanElement | null>(null);
  const [scrollPct, setScrollPct] = useState(0);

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
    lenis.on('scroll', ScrollTrigger.update);
    lenisRef.current = lenis;
    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    const updateScroll = () => {
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollPct(Math.min(100, Math.max(0, Math.round((window.scrollY / docH) * 100))));
    };
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, [route]);

  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
    const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(raf);
  }, [route, selectedProjectId]);

  useEffect(() => {
    const fw = footWordRef.current;
    if (!fw || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        fw,
        { yPercent: 64 },
        {
          yPercent: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: fw.parentElement,
            start: 'top bottom',
            end: 'bottom bottom',
            scrub: true,
          },
        }
      );
    });
    return () => ctx.revert();
  }, [route]);

  const scrollToTop = () => {
    if (lenisRef.current) lenisRef.current.scrollTo(0);
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
      case 'login':
        return <LoginPage />;
      case 'workspace':
        if (role === 'student') return <StudentWorkspace />;
        if (role === 'partner') return <PartnerWorkspace />;
        if (role === 'school_verifier') return <SchoolVerifierWorkspace />;
        if (role === 'curator') return <CuratorWorkspace />;
        if (role === 'admin') return <AdminWorkspace />;
        return <LoginPage />;
      default:
        return <HomePage />;
    }
  };

  const isFullBleed = route !== 'workspace';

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

      {/* Architectural Editorial Footer + Giant Scroll-Rising Clipped Serif Wordmark */}
      <footer className="cnl-foot mt-auto">
        <div className="cnl-foot-top">
          <div className="cnl-foot-brand">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-2.5 text-lg font-bold tracking-[-0.03em] cursor-pointer"
              style={{ color: 'var(--ink-primary)' }}
            >
              <KaryaLabMark className="w-6 h-6" />
              <span>KaryaLab</span>
            </button>
            <p>
              Etalase inovasi siswa untuk SDG 9: Industry, Innovation, and Infrastructure. Menghubungkan karya
              terverifikasi RL1 sampai RL9 dengan kebutuhan nyata UMKM dan industri Banyumas.
            </p>
            <span className="cnl-status">Ekosistem Inovasi Siswa · Banyumas &amp; Purwokerto</span>
          </div>

          <div className="cnl-foot-col">
            <h4>Platform</h4>
            <ul>
              <li>
                <button type="button" onClick={() => navigate('catalog')}>
                  Katalog Karya
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('needs')}>
                  Kebutuhan Mitra
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('matchmaker')}>
                  Matchmaker 5 Bobot
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('partners')}>
                  Direktori Mitra
                </button>
              </li>
            </ul>
          </div>

          <div className="cnl-foot-col">
            <h4>Ekosistem</h4>
            <ul>
              <li>
                <button type="button" onClick={() => navigate('catalog')}>
                  Software &amp; Aplikasi
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('catalog')}>
                  Cybersecurity &amp; Lab
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('catalog')}>
                  IoT &amp; Rekayasa
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('catalog')}>
                  Kriya &amp; Bisnis UMKM
                </button>
              </li>
            </ul>
          </div>

          <div className="cnl-foot-col">
            <h4>Tata Kelola</h4>
            <ul>
              <li>
                <button type="button" onClick={() => navigate('about')}>
                  Rubrik RL1 sampai RL9
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('about')}>
                  Hak Karya &amp; Consent
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('workspace')}>
                  Ruang Kerja Peran
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('register')}>
                  Daftar Siswa / Mitra
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="cnl-foot-word" aria-hidden="true">
          <span ref={footWordRef}>KaryaLab</span>
        </div>

        <div className="cnl-foot-bottom">
          <span>Dokumen Perencanaan KL-PD-001 · Data bertanda Contoh/Demo bersifat simulasi tanpa PII nyata.</span>
          <span className="font-mono-code">Hak cipta karya tetap pada pencipta.</span>
        </div>
      </footer>

      {/* Veltro Floating Bottom-Right Circular Scroll Progress / Back-to-Top Badge */}
      {scrollPct > 4 && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Kembali ke atas halaman"
          title={`Progres scroll ${scrollPct}% (klik untuk ke atas)`}
          className="fixed bottom-5 right-5 z-40 w-11 h-11 rounded-full shadow-lg flex items-center justify-center font-mono-code text-[11px] font-semibold cursor-pointer border"
          style={{
            background: `conic-gradient(var(--brand-crimson) ${scrollPct * 3.6}deg, var(--bg-surface) 0deg)`,
            borderColor: 'var(--border-subtle)',
            color: 'var(--ink-primary)',
          }}
        >
          <span
            className="w-8 h-8 rounded-full inline-flex items-center justify-center"
            style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--ink-primary)' }}
          >
            {scrollPct >= 92 ? '↑' : `${scrollPct}%`}
          </span>
        </button>
      )}
    </div>
  );
};

export const App: React.FC = () => (
  <AuthProvider>
    <KaryaLabProvider>
      <AppContent />
    </KaryaLabProvider>
  </AuthProvider>
);

export default App;
