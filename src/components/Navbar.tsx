import React, { useEffect, useState } from 'react';
import { useKaryaLab, type PageRoute } from '../store/KaryaLabContext';
import { useAuth } from '../auth/AuthContext';
import { CloseIcon, MenuIcon, MoonIcon, SunIcon } from './Icons';

export const KaryaLabMark: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <ellipse cx="14" cy="7.2" rx="2.6" ry="5" stroke="currentColor" strokeWidth="1.4" />
    <ellipse cx="14" cy="20.8" rx="2.6" ry="5" stroke="currentColor" strokeWidth="1.4" />
    <ellipse
      cx="8.1"
      cy="10.6"
      rx="2.6"
      ry="5"
      transform="rotate(-60 8.1 10.6)"
      stroke="currentColor"
      strokeWidth="1.4"
    />
    <ellipse
      cx="19.9"
      cy="17.4"
      rx="2.6"
      ry="5"
      transform="rotate(-60 19.9 17.4)"
      stroke="currentColor"
      strokeWidth="1.4"
    />
    <ellipse
      cx="19.9"
      cy="10.6"
      rx="2.6"
      ry="5"
      transform="rotate(60 19.9 10.6)"
      stroke="currentColor"
      strokeWidth="1.4"
    />
    <ellipse
      cx="8.1"
      cy="17.4"
      rx="2.6"
      ry="5"
      transform="rotate(60 8.1 17.4)"
      stroke="currentColor"
      strokeWidth="1.4"
    />
    <circle cx="14" cy="14" r="2.2" fill="currentColor" />
  </svg>
);

export const Navbar: React.FC = () => {
  const { theme, toggleTheme, route, navigate, state } = useKaryaLab();
  const { isAuthenticated, user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileOpen) setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const navItems: { key: PageRoute; label: string }[] = [
    { key: 'catalog', label: 'Karya' },
    { key: 'needs', label: 'Kebutuhan' },
    { key: 'matchmaker', label: 'Matchmaker' },
    { key: 'partners', label: 'Mitra' },
    { key: 'about', label: 'Tata Kelola' },
  ];

  const handleNav = (dest: PageRoute) => {
    navigate(dest);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full px-3 sm:px-6 transition-all duration-300" style={{ paddingTop: scrolled ? '12px' : '0px' }}>
      <div
        className={`mx-auto transition-[max-width,border-radius,padding,box-shadow] duration-300 ${
          scrolled
            ? 'max-w-5xl rounded-2xl border backdrop-blur-lg shadow-lg px-4 sm:px-5'
            : 'max-w-7xl border-b px-1 sm:px-2'
        }`}
        style={{
          backgroundColor: scrolled ? 'var(--glass-bg)' : 'var(--bg-canvas)',
          borderColor: scrolled ? 'var(--border-subtle)' : route === 'home' ? 'transparent' : 'var(--border-subtle)',
        }}
      >
        <div className="flex h-16 items-center justify-between gap-3">
          {/* Kiri: Emblem geometris 6-kelopak bergaya Folio + Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
            style={{ color: 'var(--ink-primary)' }}
          >
            <KaryaLabMark className="w-6 h-6 shrink-0" />
            <span className="text-[15.5px] font-semibold tracking-[-0.02em] leading-none">
              KaryaLab
            </span>
          </button>

          {/* Tengah: Tautan navigasi minimalis */}
          <nav aria-label="Navigasi utama" className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = route === item.key || (item.key === 'catalog' && route === 'project_detail');
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNav(item.key)}
                  aria-current={isActive ? 'page' : undefined}
                  className="px-3.5 py-2 text-[13.5px] rounded-lg cursor-pointer"
                  style={{
                    color: isActive ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    backgroundColor: isActive ? 'var(--bg-subtle)' : 'transparent',
                    fontWeight: isActive ? 500 : 400,
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Kanan: Pil Tema & Tombol Aksi Sesi */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            {/* Segmented Sun/Moon Pill persis gaya Folio */}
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
                <span className="hidden xl:inline text-xs max-w-[160px] truncate" style={{ color: 'var(--ink-secondary)' }}>
                  {user?.name}
                </span>
                <button
                  type="button"
                  onClick={() => handleNav('workspace')}
                  className="btn-primary !min-h-[36px] !py-1.5 !px-4 text-[13px] whitespace-nowrap"
                >
                  <span>Ruang Kerja</span>
                  {unreadCount > 0 && (
                    <span
                      className="font-mono-code inline-flex h-5 min-w-5 items-center justify-center px-1 text-[11px] rounded-md"
                      style={{ backgroundColor: 'rgba(128,128,128,0.25)' }}
                      aria-label={`${unreadCount} notifikasi belum dibaca`}
                    >
                      {unreadCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="btn-secondary !min-h-[36px] !py-1.5 !px-3.5 text-[13px]"
                >
                  Keluar
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('login')}
                  className="btn-secondary !min-h-[36px] !py-1.5 !px-3.5 text-[13px]"
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('register')}
                  className="btn-primary !min-h-[36px] !py-1.5 !px-4 text-[13px] whitespace-nowrap"
                >
                  Daftar
                </button>
              </>
            )}
          </div>

          {/* Kontrol Mobile */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="min-h-[44px] w-11 inline-flex items-center justify-center border rounded-lg cursor-pointer"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--ink-primary)',
                backgroundColor: 'var(--bg-surface)',
              }}
              aria-label={theme === 'light' ? 'Aktifkan mode gelap' : 'Aktifkan mode terang'}
            >
              {theme === 'light' ? <MoonIcon /> : <SunIcon />}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="min-h-[44px] px-3.5 inline-flex items-center gap-2 border rounded-lg text-sm font-medium cursor-pointer"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--ink-primary)',
                backgroundColor: 'var(--bg-surface)',
              }}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-panel"
            >
              {mobileOpen ? <CloseIcon /> : <MenuIcon />}
              <span>Menu</span>
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div
            id="mobile-nav-panel"
            className="lg:hidden border-t py-4 space-y-4"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <nav aria-label="Navigasi seluler" className="grid grid-cols-1 gap-1">
              {[{ key: 'home' as PageRoute, label: 'Beranda' }, ...navItems].map((item) => {
                const isActive = route === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleNav(item.key)}
                    className="min-h-[44px] w-full text-left px-3 py-2 text-sm cursor-pointer rounded-lg"
                    style={{
                      color: isActive ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                      backgroundColor: isActive ? 'var(--bg-subtle)' : 'transparent',
                      fontWeight: isActive ? 500 : 400,
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
              {isAuthenticated ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleNav('workspace')}
                    className="btn-primary w-full mt-2"
                  >
                    Buka Ruang Kerja{unreadCount > 0 ? ` (${unreadCount})` : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="btn-secondary w-full"
                  >
                    Keluar
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => handleNav('login')} className="btn-secondary w-full mt-2">
                    Masuk
                  </button>
                  <button type="button" onClick={() => handleNav('register')} className="btn-primary w-full">
                    Daftar
                  </button>
                </>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};
