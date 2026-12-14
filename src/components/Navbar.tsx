import React, { useEffect, useState } from 'react';
import { useKaryaLab, type PageRoute } from '../store/KaryaLabContext';
import { useAuth } from '../auth/AuthContext';
import { CloseIcon, MenuIcon, MoonIcon, SunIcon } from './Icons';

export const KaryaLabMark: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <rect x="2" y="2" width="24" height="24" rx="7" fill="currentColor" fillOpacity="0.1" />
    <path
      d="M8.5 7.5v13M8.5 14l7.5-6.5M12.5 10.6L19.5 20.5"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const Navbar: React.FC = () => {
  const { theme, toggleTheme, route, navigate, state } = useKaryaLab();
  const { isAuthenticated, user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navItems: { key: PageRoute; label: string; badge?: string }[] = [
    { key: 'catalog', label: 'Karya' },
    { key: 'needs', label: 'Kebutuhan' },
    { key: 'matchmaker', label: 'Matchmaker', badge: '5 Bobot' },
    { key: 'partners', label: 'Mitra' },
    { key: 'about', label: 'Tata Kelola' },
  ];

  const handleNav = (dest: PageRoute) => {
    navigate(dest);
    setMobileOpen(false);
    setDrawerOpen(false);
  };

  return (
    <>
      {/* Veltro-inspired floating rounded-full pill header */}
      <header className="sticky top-0 z-40 w-full px-3 sm:px-6 pt-3 pb-2 pointer-events-none">
        <div
          className={`pointer-events-auto mx-auto rounded-full border backdrop-blur-md transition-all duration-300 ${
            scrolled ? 'max-w-5xl shadow-lg px-3 sm:px-4' : 'max-w-7xl shadow-sm px-3 sm:px-5'
          }`}
          style={{
            backgroundColor: 'var(--glass-bg)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex h-14 sm:h-[60px] items-center justify-between gap-2">
            {/* Brand Left */}
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="flex items-center gap-2.5 pl-1 pr-2 text-left cursor-pointer shrink-0"
              style={{ color: 'var(--ink-primary)' }}
            >
              <KaryaLabMark className="w-7 h-7 shrink-0" />
              <span className="font-display text-[17px] font-semibold tracking-[-0.03em] leading-none">KaryaLab</span>
            </button>

            {/* Center Links (calm warm-stone active pill) */}
            <nav aria-label="Navigasi utama" className="hidden lg:flex items-center gap-1">
              {navItems.map((item) => {
                const isActive = route === item.key || (item.key === 'catalog' && route === 'project_detail');
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleNav(item.key)}
                    aria-current={isActive ? 'page' : undefined}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13.5px] rounded-full cursor-pointer"
                    style={{
                      color: isActive ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                      backgroundColor: isActive ? 'var(--bg-subtle)' : 'transparent',
                      fontWeight: isActive ? 600 : 500,
                    }}
                  >
                    <span>{item.label}</span>
                    {item.badge && (
                      <span
                        className="text-[10px] font-mono-code font-medium px-1.5 py-0.5 rounded-full leading-none border"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--ink-secondary)',
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Right Controls: Quick 4-Dot Info Drawer + Theme Pill + Auth CTA */}
            <div className="hidden lg:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Buka panel informasi cepat"
                title="Informasi & Akses Cepat"
                className="w-9 h-9 rounded-full border inline-flex items-center justify-center cursor-pointer"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--ink-primary)',
                }}
              >
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                  <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" />
                  <rect x="9" y="2.5" width="4.5" height="4.5" rx="1" />
                  <rect x="2.5" y="9" width="4.5" height="4.5" rx="1" />
                  <rect x="9" y="9" width="4.5" height="4.5" rx="1" />
                </svg>
              </button>

              <div
                className="inline-flex items-center p-0.5 rounded-full border"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
                role="group"
                aria-label="Pilih tema tampilan"
              >
                <button
                  type="button"
                  onClick={() => theme === 'dark' && toggleTheme()}
                  aria-label="Aktifkan mode terang"
                  aria-pressed={theme === 'light'}
                  className="w-7 h-7 rounded-full inline-flex items-center justify-center cursor-pointer"
                  style={{
                    backgroundColor: theme === 'light' ? 'var(--bg-subtle)' : 'transparent',
                    color: theme === 'light' ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                  }}
                >
                  <SunIcon className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => theme === 'light' && toggleTheme()}
                  aria-label="Aktifkan mode gelap"
                  aria-pressed={theme === 'dark'}
                  className="w-7 h-7 rounded-full inline-flex items-center justify-center cursor-pointer"
                  style={{
                    backgroundColor: theme === 'dark' ? 'var(--bg-subtle)' : 'transparent',
                    color: theme === 'dark' ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                  }}
                >
                  <MoonIcon className="w-3.5 h-3.5" />
                </button>
              </div>

              {isAuthenticated ? (
                <>
                  <span className="hidden xl:inline text-xs max-w-[140px] truncate" style={{ color: 'var(--ink-secondary)' }}>
                    {user?.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleNav('workspace')}
                    className="btn-dark-pill whitespace-nowrap"
                  >
                    <span>Ruang Kerja</span>
                    {unreadCount > 0 && (
                      <span
                        className="font-mono-code inline-flex h-5 min-w-5 items-center justify-center px-1 text-[10px] rounded-full"
                        style={{ backgroundColor: 'rgba(128,128,128,0.28)' }}
                        aria-label={`${unreadCount} notifikasi belum dibaca`}
                      >
                        {unreadCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="text-[13px] font-medium px-2.5 py-1.5 rounded-full cursor-pointer"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    Keluar
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleNav('login')}
                    className="text-[13.5px] font-medium px-3 py-1.5 rounded-full cursor-pointer"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav('register')}
                    className="btn-dark-pill whitespace-nowrap"
                  >
                    Daftar
                  </button>
                </>
              )}
            </div>

            {/* Mobile Controls */}
            <div className="flex lg:hidden items-center gap-1.5">
              <button
                type="button"
                onClick={toggleTheme}
                className="w-10 h-10 rounded-full border inline-flex items-center justify-center cursor-pointer"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--ink-primary)',
                }}
                aria-label={theme === 'light' ? 'Aktifkan mode gelap' : 'Aktifkan mode terang'}
              >
                {theme === 'light' ? <MoonIcon className="w-4 h-4" /> : <SunIcon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                className="h-10 px-3.5 rounded-full border inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--ink-primary)',
                }}
                aria-expanded={mobileOpen}
                aria-controls="mobile-nav-panel"
              >
                {mobileOpen ? <CloseIcon className="w-4 h-4" /> : <MenuIcon className="w-4 h-4" />}
                <span>MENU</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Dropdown Panel */}
        {mobileOpen && (
          <div
            id="mobile-nav-panel"
            className="pointer-events-auto lg:hidden mx-auto mt-2 max-w-md rounded-2xl border p-4 shadow-xl enter-gentle"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <nav aria-label="Navigasi seluler" className="grid grid-cols-1 gap-1">
              {[{ key: 'home' as PageRoute, label: 'Beranda' }, ...navItems].map((item) => {
                const isActive = route === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleNav(item.key)}
                    className="min-h-[44px] w-full text-left px-3.5 py-2 text-sm rounded-xl cursor-pointer"
                    style={{
                      color: 'var(--ink-primary)',
                      backgroundColor: isActive ? 'var(--bg-subtle)' : 'transparent',
                      fontWeight: isActive ? 600 : 500,
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}

              <div className="pt-3 mt-2 border-t grid grid-cols-2 gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
                {isAuthenticated ? (
                  <>
                    <button type="button" onClick={() => handleNav('workspace')} className="btn-primary text-xs">
                      Ruang Kerja
                    </button>
                    <button type="button" onClick={() => void logout()} className="btn-secondary text-xs">
                      Keluar
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => handleNav('login')} className="btn-secondary text-xs">
                      Masuk
                    </button>
                    <button type="button" onClick={() => handleNav('register')} className="btn-primary text-xs">
                      Daftar
                    </button>
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Veltro-inspired Off-Canvas Quick Info Drawer (4-Dot Trigger) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
          onMouseDown={(e) => e.target === e.currentTarget && setDrawerOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Informasi cepat KaryaLab"
            className="w-full max-w-sm h-full p-6 sm:p-8 flex flex-col justify-between overflow-y-auto shadow-2xl border-l"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <KaryaLabMark className="w-7 h-7" />
                  <span className="font-display text-base font-semibold tracking-[-0.02em]">KaryaLab</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Tutup panel"
                  className="w-9 h-9 rounded-full border inline-flex items-center justify-center cursor-pointer"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-primary)' }}
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Etalase inovasi siswa berbasis verifikasi Readiness Level RL1 sampai RL9, Matchmaker 5 bobot transparan,
                dan perlindungan hak karya untuk kolaborasi UMKM Banyumas.
              </p>

              <div className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="surface-subtle p-3.5 space-y-0.5">
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--brand-crimson)' }}>
                    Kurasi &amp; Pencocokan
                  </div>
                  <div className="text-sm font-semibold">Rubrik RL1-RL9 &amp; Matchmaker 5 Bobot</div>
                  <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                    Pemisahan Self RL dengan Verified RL serta pencocokan kebutuhan UMKM secara transparan.
                  </p>
                </div>

                <div className="surface-subtle p-3.5 space-y-0.5">
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--brand-teal)' }}>
                    Perlindungan Karya
                  </div>
                  <div className="text-sm font-semibold">Accepted tidak sama dengan Authorized</div>
                  <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                    Hak cipta tetap pada pencipta; izin akses dicatat melalui Consent Record terpisah.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
              <button type="button" onClick={() => handleNav('matchmaker')} className="btn-primary w-full text-sm">
                Buka Matchmaker 5 Bobot
              </button>
              <button type="button" onClick={() => handleNav('register')} className="btn-secondary w-full text-sm">
                Daftar Akun Siswa / Mitra
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
