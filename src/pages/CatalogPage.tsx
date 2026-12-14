import React, { useMemo, useState } from 'react';
import { useKaryaLab } from '../store/KaryaLabContext';
import { CATEGORIES, getCategoryById } from '../domain/readiness';
import { getPublicSafeProject } from '../domain/guards';
import type { CategoryId } from '../domain/types';
import { ReadinessMeter, StatusTag } from '../components/ReadinessMeter';
import { getProjectPhoto } from '../components/ProjectVisualPreview';
import { SearchIcon } from '../components/Icons';

export const CatalogPage: React.FC = () => {
  const { state, navigate, isLoadingView, simulatedError, setSimulatedError, triggerLoadingPreview } = useKaryaLab();
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CategoryId>('all');
  const [majorFilter, setMajorFilter] = useState<string>('all');
  const [minVerifiedRL, setMinVerifiedRL] = useState<number>(0);

  const publishedProjects = useMemo(
    () =>
      state.projects
        .map((p) => getPublicSafeProject(p))
        .filter((p): p is NonNullable<typeof p> => p !== null),
    [state.projects]
  );

  const majors = useMemo(
    () => Array.from(new Set(publishedProjects.map((p) => p.major))).sort(),
    [publishedProjects]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publishedProjects.filter((p) => {
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
      if (majorFilter !== 'all' && p.major !== majorFilter) return false;
      if (minVerifiedRL > 0 && (p.verifiedReadinessLevel ?? 0) < minVerifiedRL) return false;
      if (!q) return true;
      const hay = `${p.title} ${p.tagline} ${p.problemStatement} ${p.tags.join(' ')} ${p.technologies.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [publishedProjects, query, categoryFilter, majorFilter, minVerifiedRL]);

  const resetFilters = () => {
    setQuery('');
    setCategoryFilter('all');
    setMajorFilter('all');
    setMinVerifiedRL(0);
    setSimulatedError(null);
  };

  return (
    <div className="w-full">
      {/* ===================================================================
          BAND 1: EDITORIAL PAGE HERO (WARM PAPER)
         =================================================================== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-12 sm:pb-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-3xl space-y-4">
            <span className="vlt-eyebrow">Etalase Karya</span>
            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-medium leading-[1.12] tracking-[-0.035em] text-balance">
              Katalog Karya Siswa Terpublikasi
            </h1>
            <p className="text-sm sm:text-base lg:text-lg leading-relaxed max-w-2xl" style={{ color: 'var(--ink-secondary)' }}>
              Seluruh jurusan di SMK Telkom Purwokerto dapat mempublikasikan karya lintas disiplin setelah melewati
              moderasi. Data pribadi siswa tidak ditampilkan di halaman publik.
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-4 shrink-0">
            <div className="flex items-center gap-8">
              <div>
                <div className="font-display tabular-nums text-3xl sm:text-4xl font-medium" style={{ color: 'var(--brand-crimson)' }}>
                  {publishedProjects.length}
                </div>
                <div className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                  Karya Terpublikasi
                </div>
              </div>
              <div className="h-10 w-px" style={{ backgroundColor: 'var(--border-subtle)' }} />
              <div>
                <div className="font-display tabular-nums text-3xl sm:text-4xl font-medium">
                  {CATEGORIES.length}
                </div>
                <div className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                  Kategori Lintas Jurusan
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={triggerLoadingPreview} className="btn-secondary text-xs !min-h-[36px] !px-3.5">
                Uji Status Memuat
              </button>
              <button
                type="button"
                onClick={() =>
                  setSimulatedError(
                    simulatedError
                      ? null
                      : 'Simulasi galat: gagal membaca indeks katalog lokal. Tekan tombol Muat Ulang untuk memulihkan.'
                  )
                }
                className="btn-secondary text-xs !min-h-[36px] !px-3.5"
              >
                {simulatedError ? 'Pulihkan Galat' : 'Uji Status Galat'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          BAND 2: SOFT LINEN STONE — CATEGORY PILLS & FILTER CONTROLS
         =================================================================== */}
      <section aria-label="Filter katalog karya" className="vlt-soft-band py-8 border-y" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-5">
          {/* Quick Category Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium border cursor-pointer"
              style={
                categoryFilter === 'all'
                  ? { backgroundColor: 'var(--cta-bg)', color: 'var(--cta-ink)', borderColor: 'var(--cta-bg)' }
                  : { backgroundColor: 'var(--bg-surface)', color: 'var(--ink-secondary)', borderColor: 'var(--border-subtle)' }
              }
            >
              Semua Kategori
            </button>
            {CATEGORIES.map((c) => {
              const active = categoryFilter === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategoryFilter(c.id)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-medium border cursor-pointer"
                  style={
                    active
                      ? { backgroundColor: 'var(--cta-bg)', color: 'var(--cta-ink)', borderColor: 'var(--cta-bg)' }
                      : { backgroundColor: 'var(--bg-surface)', color: 'var(--ink-secondary)', borderColor: 'var(--border-subtle)' }
                  }
                >
                  {c.name.split(' & ')[0]}
                </button>
              );
            })}
          </div>

          <div className="surface-card p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-3.5">
            <div className="md:col-span-5">
              <label htmlFor="catalog-search" className="block text-xs font-semibold mb-1.5">
                Cari judul, masalah, tag, atau teknologi
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--ink-secondary)' }}>
                  <SearchIcon />
                </span>
                <input
                  id="catalog-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Contoh: stok, kantin, Wi-Fi, kemasan..."
                  className="field-input !pl-9"
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <label htmlFor="catalog-category" className="block text-xs font-semibold mb-1.5">
                Kategori Karya
              </label>
              <select
                id="catalog-category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | CategoryId)}
                className="field-input"
              >
                <option value="all">Semua Kategori</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="catalog-major" className="block text-xs font-semibold mb-1.5">
                Jurusan / Kelas
              </label>
              <select
                id="catalog-major"
                value={majorFilter}
                onChange={(e) => setMajorFilter(e.target.value)}
                className="field-input"
              >
                <option value="all">Semua Jurusan</option>
                {majors.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="catalog-rl" className="block text-xs font-semibold mb-1.5">
                Min. Verified RL
              </label>
              <select
                id="catalog-rl"
                value={minVerifiedRL}
                onChange={(e) => setMinVerifiedRL(Number(e.target.value))}
                className="field-input"
              >
                <option value={0}>Semua (Termasuk Belum Verifikasi)</option>
                <option value={3}>Verified RL3+</option>
                <option value={4}>Verified RL4+</option>
                <option value={5}>Verified RL5+</option>
                <option value={6}>Verified RL6+</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          BAND 3: WARM PAPER — PORTFOLIO SHOWCASE GRID
         =================================================================== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-8">
        {isLoadingView ? (
          <div role="status" aria-live="polite" className="surface-card p-10 text-center space-y-2">
            <p className="font-display text-lg font-medium">Memuat daftar karya terpublikasi...</p>
            <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Memeriksa status moderasi dan memisahkan hasil penilaian mandiri dari hasil kurator.
            </p>
          </div>
        ) : simulatedError ? (
          <div
            role="alert"
            className="rounded-2xl border p-8 space-y-3"
            style={{
              backgroundColor: 'var(--brand-crimson-soft)',
              borderColor: 'var(--brand-crimson)',
            }}
          >
            <h2 className="text-xl font-medium">Katalog tidak dapat dimuat</h2>
            <p className="text-sm">{simulatedError}</p>
            <button type="button" onClick={() => setSimulatedError(null)} className="btn-primary text-sm">
              Muat Ulang Katalog
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="surface-card p-10 text-center space-y-3">
            <h2 className="text-xl font-medium">Tidak ada karya yang cocok dengan filter saat ini</h2>
            <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--ink-secondary)' }}>
              Coba longgarkan filter Verified RL, pilih kategori lain, atau bersihkan kata kunci pencarian Anda.
            </p>
            <button type="button" onClick={resetFilters} className="btn-primary text-sm">
              Atur Ulang Semua Filter
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                Menampilkan <strong style={{ color: 'var(--ink-primary)' }}>{filtered.length}</strong> dari{' '}
                {publishedProjects.length} karya terpublikasi.
              </p>
              {(query || categoryFilter !== 'all' || majorFilter !== 'all' || minVerifiedRL > 0) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold hover:underline cursor-pointer"
                  style={{ color: 'var(--brand-crimson)' }}
                >
                  Atur Ulang Filter
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
              {filtered.map((project) => {
                const photo = getProjectPhoto(project.slug, project.categoryId);
                return (
                  <article key={project.id} className="group surface-card p-5 sm:p-6 flex flex-col justify-between gap-5">
                    <div className="space-y-4">
                      <button
                        type="button"
                        onClick={() => navigate('project_detail', { projectId: project.id })}
                        aria-label={`Lihat detail karya ${project.title}`}
                        className="relative block w-full h-56 sm:h-64 rounded-xl overflow-hidden border cursor-pointer text-left"
                        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
                      >
                        <img
                          src={photo.src}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                        />
                        <div
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background:
                              'linear-gradient(180deg, rgba(22, 21, 19, 0.04) 45%, rgba(22, 21, 19, 0.62) 100%)',
                          }}
                          aria-hidden="true"
                        />
                        <span
                          className="vlt-port-arrow absolute top-3 right-3 w-9 h-9 rounded-full inline-flex items-center justify-center text-sm shadow-md transition-all duration-300 group-hover:scale-110"
                          aria-hidden="true"
                        >
                          &#8599;
                        </span>
                        <span
                          className="pointer-events-none absolute bottom-3 left-3 text-xs font-medium px-2.5 py-1 rounded-full backdrop-blur-md border"
                          style={{
                            backgroundColor: 'rgba(22, 21, 19, 0.76)',
                            borderColor: 'rgba(245, 243, 238, 0.16)',
                            color: '#f5f3ee',
                          }}
                        >
                          {photo.label} · {project.major}
                        </span>
                      </button>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="folio-pill-blue text-xs font-medium px-2.5 py-0.5 rounded-full">
                            {getCategoryById(project.categoryId).name}
                          </span>
                          <StatusTag label={`${project.major} (${project.year})`} tone="neutral" />
                        </div>
                        {project.isDemoSample && (
                          <span className="text-xs" style={{ color: 'var(--ink-faint)' }}>
                            Data Contoh
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <h2 className="text-xl sm:text-2xl font-medium leading-snug">
                          <button
                            type="button"
                            onClick={() => navigate('project_detail', { projectId: project.id })}
                            className="text-left hover:underline cursor-pointer"
                          >
                            {project.title}
                          </button>
                        </h2>
                        <p className="text-sm leading-relaxed line-clamp-2" style={{ color: 'var(--ink-secondary)' }}>
                          {project.tagline}
                        </p>
                      </div>

                      <ReadinessMeter
                        selfLevel={project.selfReadinessLevel}
                        verifiedLevel={project.verifiedReadinessLevel}
                        compact
                      />

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {project.technologies.slice(0, 4).map((tech) => (
                          <span
                            key={tech}
                            className="rounded-full px-2.5 py-0.5 text-xs border"
                            style={{
                              backgroundColor: 'var(--bg-elevated)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--ink-secondary)',
                            }}
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div
                      className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <span className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                        {project.ownershipType === 'team'
                          ? project.ownerTeamType === 'permanent'
                            ? 'Permanent Team'
                            : 'Flexible Project Team'
                          : 'Karya Individu'}{' '}
                        · {project.ownerDisplayName}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate('project_detail', { projectId: project.id })}
                        className="vlt-arrow-link inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer hover:underline"
                        style={{ color: 'var(--brand-crimson)' }}
                      >
                        <span>Lihat Detail</span>
                        <span className="vlt-arrow" aria-hidden="true">&#8599;</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* ===================================================================
          BAND 4: WARM CHARCOAL CTA BAND
         =================================================================== */}
      <section className="vlt-dark-band py-16">
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <span className="vlt-eyebrow-dark">Pencocokan Otomatis</span>
            <h2 className="text-2xl sm:text-3xl font-medium">
              Cocokkan Karya di Katalog dengan Kebutuhan Nyata UMKM
            </h2>
            <p className="text-sm" style={{ color: 'var(--ink-dark-secondary)' }}>
              Gunakan Matchmaker 5 bobot untuk memeringkat karya berdasarkan keselarasan masalah dan tingkat kesiapan.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button type="button" onClick={() => navigate('matchmaker')} className="btn-on-dark text-sm">
              Buka Matchmaker &#8599;
            </button>
            <button
              type="button"
              onClick={() => navigate('needs')}
              className="inline-flex items-center justify-center min-h-[42px] px-5 rounded-full border text-sm font-medium hover:bg-white/10 cursor-pointer"
              style={{ borderColor: 'rgba(245, 243, 238, 0.24)', color: '#f5f3ee' }}
            >
              Lihat Kebutuhan Mitra
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
