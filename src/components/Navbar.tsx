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

export const Navbar: React.FC = () => {
  const { role, setRole, theme, toggleTheme, route, navigate, state } = useKaryaLab();
  const [mobileOpen, setMobileOpen] = useState(false);

  const unreadCount = state.notifications.filter((n) => n.targetRole === role && !n.read).length;
  const activeRoleMeta = ROLE_OPTIONS.find((r) => r.key === role) ?? ROLE_OPTIONS[0];
  const isDarkHeroHeader = route === 'home';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileOpen) setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const navItems: { key: PageRoute; label: string }[] = [
    { key: 'home', label: 'Beranda' },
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

  const headerBg = isDarkHeroHeader ? '#0A0B0D' : 'var(--bg-surface)';
  const headerBorder = isDarkHeroHeader ? 'rgba(255, 255, 255, 0.14)' : 'var(--border-subtle)';
  const headerInk = isDarkHeroHeader ? '#FFFFFF' : 'var(--ink-primary)';
  const headerMuted = isDarkHeroHeader ? '#B8BCC4' : 'var(--ink-secondary)';

  return (
    <header
      className="sticky top-0 z-40 border-b"
      style={{
        backgroundColor: headerBg,
        borderColor: headerBorder,
      }}
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-0">
        <div className="flex h-16 items-stretch justify-between">
          {/* Brand Industrial Mark (kiri, dengan batas vertikal halus di desktop) */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex items-center gap-2.5 text-left cursor-pointer lg:px-6 lg:border-r shrink-0"
            style={{ borderColor: headerBorder }}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="none" aria-hidden="true">
              <path
                d="M12 3.5L20.5 19H3.5L12 3.5Z"
                stroke={headerInk}
                strokeWidth="1.8"
                strokeLinejoin="miter"
              />
              <rect x="10.2" y="13.2" width="3.6" height="3.6" fill="#0A33FF" />
            </svg>
            <span
              className="text-[15px] font-semibold tracking-[0.06em] uppercase leading-none"
              style={{ color: headerInk }}
            >
              KARYALAB
            </span>
          </button>

          {/* Navigasi Industrial satu baris */}
          <nav aria-label="Navigasi utama" className="hidden lg:flex items-center gap-1 px-4">
            {navItems.map((item) => {
              const isActive = route === item.key || (item.key === 'catalog' && route === 'project_detail');
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNav(item.key)}
                  aria-current={isActive ? 'page' : undefined}
                  className="relative h-full px-3.5 text-sm cursor-pointer inline-flex items-center"
                  style={{
                    color: isActive ? headerInk : headerMuted,
                    fontWeight: isActive ? 500 : 400,
                  }}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-3.5 right-3.5 bottom-0 h-[2px]"
                      style={{ backgroundColor: '#0A33FF' }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Kontrol kanan flush industrial (terinspirasi tombol biru flush Enercon) */}
          <div className="hidden lg:flex items-stretch shrink-0">
            <div
              className="flex items-center px-3 border-l"
              style={{ borderColor: headerBorder }}
            >
              <label htmlFor="role-switcher-desktop" className="sr-only">
                Pilih Peran Simulasi Demo
              </label>
              <select
                id="role-switcher-desktop"
                value={role}
                onChange={(e) => setRole(e.target.value as RoleKey)}
                aria-label="Pilih Peran Simulasi Demo"
                className="px-2.5 py-1.5 text-xs font-medium cursor-pointer rounded-[2px] border"
                style={{
                  backgroundColor: isDarkHeroHeader ? '#151820' : 'var(--bg-subtle)',
                  color: headerInk,
                  borderColor: isDarkHeroHeader ? 'rgba(255,255,255,0.2)' : 'var(--border-strong)',
                }}
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option
                    key={opt.key}
                    value={opt.key}
                    style={{ backgroundColor: '#121418', color: '#FFFFFF' }}
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="px-4 inline-flex items-center justify-center border-l cursor-pointer"
              style={{
                borderColor: headerBorder,
                color: headerInk,
              }}
              aria-label={theme === 'light' ? 'Aktifkan mode gelap' : 'Aktifkan mode terang'}
              title={theme === 'light' ? 'Mode Gelap' : 'Mode Terang'}
            >
              {theme === 'light' ? <MoonIcon /> : <SunIcon />}
            </button>

            {role === 'visitor' ? (
              <button
                type="button"
                onClick={() => handleNav('register')}
                className="px-6 inline-flex items-center justify-center text-sm font-medium cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: '#0A33FF',
                  color: '#FFFFFF',
                }}
              >
                Masuk / Daftar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('workspace')}
                className="px-6 inline-flex items-center justify-center gap-2 text-sm font-medium cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: '#0A33FF',
                  color: '#FFFFFF',
                }}
              >
                <span>{activeRoleMeta.workspaceLabel}</span>
                {unreadCount > 0 && (
                  <span
                    className="font-mono-code inline-flex h-5 min-w-5 items-center justify-center px-1 text-xs rounded-[2px]"
                    style={{ backgroundColor: 'rgba(255,255,255,0.22)', color: '#FFFFFF' }}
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
              className="min-h-[44px] w-11 inline-flex items-center justify-center border rounded-[2px] cursor-pointer"
              style={{ borderColor: headerBorder, color: headerInk }}
              aria-label={theme === 'light' ? 'Aktifkan mode gelap' : 'Aktifkan mode terang'}
            >
              {theme === 'light' ? <MoonIcon /> : <SunIcon />}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="min-h-[44px] px-3.5 inline-flex items-center gap-2 border rounded-[2px] text-sm font-medium cursor-pointer"
              style={{ borderColor: headerBorder, color: headerInk }}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-panel"
            >
              {mobileOpen ? <CloseIcon /> : <MenuIcon />}
              <span>Menu</span>
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-panel"
          className="lg:hidden border-t px-4 py-4 space-y-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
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
            {navItems.map((item) => {
              const isActive = route === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNav(item.key)}
                  className="min-h-[44px] w-full text-left px-3 py-2 text-sm cursor-pointer rounded-[2px]"
                  style={{
                    color: isActive ? 'var(--brand-crimson)' : 'var(--ink-primary)',
                    backgroundColor: isActive ? 'var(--brand-crimson-soft)' : 'transparent',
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
    </header>
  );
};
