import React, { useEffect, useState } from 'react';
import { useKaryaLab, type PageRoute } from '../store/KaryaLabContext';
import type { RoleKey } from '../domain/types';
import { CloseIcon, MenuIcon, MoonIcon, SunIcon } from './Icons';

const ROLE_OPTIONS: { key: RoleKey; label: string; workspaceLabel: string }[] = [
  { key: 'visitor', label: 'Pengunjung', workspaceLabel: 'Publik' },
  { key: 'student', label: 'Siswa', workspaceLabel: 'Ruang Siswa' },
  { key: 'partner', label: 'Mitra UMKM', workspaceLabel: 'Ruang Mitra' },
  { key: 'school_verifier', label: 'School Verifier', workspaceLabel: 'Antrean Verifier' },
  { key: 'curator', label: 'Kurator RL', workspaceLabel: 'Antrean Kurator' },
  { key: 'admin', label: 'Platform Admin', workspaceLabel: 'Panel Admin' },
];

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
  const { role, setRole, theme, toggleTheme, route, navigate, state } = useKaryaLab();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const unreadCount = state.notifications.filter((n) => n.targetRole === role && !n.read).length;
  const activeRoleMeta = ROLE_OPTIONS.find((r) => r.key === role) ?? ROLE_OPTIONS[0];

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

          {/* Kanan: Role Switcher, Segmented Theme Pill, & Tombol Aksi Folio */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <label htmlFor="role-switcher-desktop" className="sr-only">
              Pilih Peran Simulasi Demo
            </label>
            <select
              id="role-switcher-desktop"
              value={role}
              onChange={(e) => setRole(e.target.value as RoleKey)}
              aria-label="Pilih Peran Simulasi Demo"
              className="h-9 px-2.5 text-xs font-medium cursor-pointer rounded-lg border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--ink-primary)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {ROLE_OPTIONS.map((opt) => (
                <option
                  key={opt.key}
                  value={opt.key}
                  style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--ink-primary)' }}
                >
                  Peran: {opt.label}
                </option>
              ))}
            </select>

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

            {role === 'visitor' ? (
              <>
                {!scrolled && (
                  <button
                    type="button"
                    onClick={() => handleNav('register')}
                    className="btn-secondary !min-h-[36px] !py-1.5 !px-3.5 text-[13px]"
                  >
                    Masuk
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleNav('register')}
                  className="btn-primary !min-h-[36px] !py-1.5 !px-4 text-[13px] whitespace-nowrap"
                >
                  {scrolled ? 'Mulai Sekarang' : 'Daftar'}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('workspace')}
                className="btn-primary !min-h-[36px] !py-1.5 !px-4 text-[13px] whitespace-nowrap"
              >
                <span>{activeRoleMeta.workspaceLabel}</span>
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
            <div className="space-y-1.5">
              <label
                htmlFor="role-switcher-mobile"
                className="block text-xs font-medium"
                style={{ color: 'var(--ink-secondary)' }}
              >
                Peran simulasi demo
              </label>
              <select
                id="role-switcher-mobile"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value as RoleKey);
                  setMobileOpen(false);
                }}
                className="field-input text-sm"
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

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
              {role === 'visitor' ? (
                <button
                  type="button"
                  onClick={() => handleNav('register')}
                  className="btn-primary w-full mt-2"
                >
                  Masuk / Daftar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleNav('workspace')}
                  className="btn-primary w-full mt-2"
                >
                  Buka {activeRoleMeta.workspaceLabel}
                  {unreadCount > 0 ? ` (${unreadCount})` : ''}
                </button>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};
