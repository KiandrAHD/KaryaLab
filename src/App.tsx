import React from 'react';
import { KaryaLabProvider, useKaryaLab } from './store/KaryaLabContext';
import { Navbar } from './components/Navbar';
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
  const { route, role, navigate, resetDemoData } = useKaryaLab();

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
        className={isFullBleed ? 'flex-1 w-full' : 'flex-1 mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-10'}
      >
        {renderPage()}
      </main>

      <footer
        className="border-t mt-auto"
        style={{
          backgroundColor: '#0A0B0D',
          borderColor: 'rgba(255, 255, 255, 0.12)',
          color: '#FFFFFF',
        }}
      >
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10 py-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7 space-y-2">
            <p className="text-sm font-semibold tracking-[0.06em] uppercase" style={{ color: '#FFFFFF' }}>
              KARYALAB · SMK TELKOM PURWOKERTO
            </p>
            <p className="text-xs leading-relaxed max-w-xl" style={{ color: '#B8BCC4' }}>
              SDG 9: Industry, Innovation, and Infrastructure. Prototipe web lokal dari dokumen perencanaan KL-PD-001. Data
              siswa dan mitra bertanda Demo/Contoh adalah simulasi tanpa data pribadi nyata. Hak karya tetap pada pencipta.
            </p>
          </div>

          <div className="md:col-span-5 flex flex-wrap md:justify-end items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('catalog')}
              className="btn-hero-outline !min-h-[40px] !py-1.5 !px-3.5 text-xs"
            >
              Katalog Karya
            </button>
            <button
              type="button"
              onClick={() => navigate('matchmaker')}
              className="btn-hero-outline !min-h-[40px] !py-1.5 !px-3.5 text-xs"
            >
              Matchmaker
            </button>
            <button
              type="button"
              onClick={() => navigate('about')}
              className="btn-hero-outline !min-h-[40px] !py-1.5 !px-3.5 text-xs"
            >
              Tata Kelola
            </button>
            <button
              type="button"
              onClick={resetDemoData}
              className="btn-hero-outline !min-h-[40px] !py-1.5 !px-3.5 text-xs"
              title="Kembalikan data simulasi lokal ke kondisi awal"
            >
              Reset Data Demo
            </button>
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
