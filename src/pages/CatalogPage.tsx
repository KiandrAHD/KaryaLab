import React, { useMemo, useState } from 'react';
import { useKaryaLab } from '../store/KaryaLabContext';
import { CATEGORIES, getCategoryById } from '../domain/readiness';
import { getPublicSafeProject } from '../domain/guards';
import type { CategoryId } from '../domain/types';
import { ReadinessMeter, StatusTag } from '../components/ReadinessMeter';
import { ProjectVisualPreview } from '../components/ProjectVisualPreview';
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
    <div className="space-y-8 pb-16 pt-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-5" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="max-w-2xl">
          <h1 className="font-serif-display text-3xl sm:text-4xl">Katalog Karya Siswa Terpublikasi</h1>
          <p className="text-sm sm:text-base mt-1.5" style={{ color: 'var(--ink-secondary)' }}>
            Seluruh jurusan di SMK Telkom Purwokerto dapat mempublikasikan karya lintas disiplin setelah melewati moderasi.
            Data pribadi siswa tidak ditampilkan di halaman ini.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={triggerLoadingPreview} className="btn-secondary text-xs">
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
            className="btn-secondary text-xs"
          >
            {simulatedError ? 'Pulihkan Galat' : 'Uji Status Galat'}
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <section aria-label="Filter katalog karya" className="surface-card p-4 sm:p-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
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
      </section>

      {/* States: Loading / Error / Empty / Data */}
      {isLoadingView ? (
        <div role="status" aria-live="polite" className="surface-card p-8 text-center space-y-2">
          <p className="font-semibold">Memuat daftar karya terpublikasi...</p>
          <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
            Memeriksa status moderasi dan memisahkan hasil penilaian mandiri dari hasil kurator.
          </p>
        </div>
      ) : simulatedError ? (
        <div
          role="alert"
          className="rounded-lg border p-6 space-y-3"
          style={{
            backgroundColor: 'var(--brand-crimson-soft)',
            borderColor: 'var(--brand-crimson)',
          }}
        >
          <h2 className="text-lg font-bold">Katalog tidak dapat dimuat</h2>
          <p className="text-sm">{simulatedError}</p>
          <button type="button" onClick={() => setSimulatedError(null)} className="btn-primary text-sm">
            Muat Ulang Katalog
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="surface-card p-8 text-center space-y-3">
          <h2 className="text-lg font-bold">Tidak ada karya yang cocok dengan filter saat ini</h2>
          <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--ink-secondary)' }}>
            Coba longgarkan filter Verified RL, pilih kategori lain, atau bersihkan kata kunci pencarian Anda.
          </p>
          <button type="button" onClick={resetFilters} className="btn-primary text-sm">
            Atur Ulang Semua Filter
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm font-medium" style={{ color: 'var(--ink-secondary)' }}>
            Menampilkan {filtered.length} dari {publishedProjects.length} karya terpublikasi (data contoh prototipe).
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filtered.map((project) => (
              <article key={project.id} className="bento-card p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3.5">
                  <ProjectVisualPreview slug={project.slug} categoryId={project.categoryId} compact />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <StatusTag label={getCategoryById(project.categoryId).name} tone="teal" />
                      <StatusTag label={`${project.major} (${project.year})`} tone="neutral" />
                    </div>
                    {project.isDemoSample && (
                      <span className="text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
                        Data Contoh
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="text-xl font-bold">
                      <button
                        type="button"
                        onClick={() => navigate('project_detail', { projectId: project.id })}
                        className="text-left hover:underline cursor-pointer"
                      >
                        {project.title}
                      </button>
                    </h2>
                    <p className="text-sm mt-1.5 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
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
                        className="font-mono-code rounded px-2 py-0.5 text-xs border"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--ink-primary)',
                        }}
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                  <span className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                    {project.ownershipType === 'team'
                      ? project.ownerTeamType === 'permanent'
                        ? 'Permanent Team'
                        : 'Flexible Project Team'
                      : 'Karya Individu'}{' '}
                    | {project.ownerDisplayName}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('project_detail', { projectId: project.id })}
                    className="btn-secondary text-sm"
                  >
                    Lihat Detail
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
