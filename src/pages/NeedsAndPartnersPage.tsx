import React, { useMemo, useState } from 'react';
import { useKaryaLab } from '../store/KaryaLabContext';
import { CATEGORIES, getCategoryById } from '../domain/readiness';
import type { CategoryId } from '../domain/types';
import { StatusTag } from '../components/ReadinessMeter';
import { getNeedPhoto, getPartnerPhoto } from '../components/ProjectVisualPreview';
import { ReportModal } from '../components/ReportModal';
import { FlagIcon, SearchIcon, ShieldCheckIcon } from '../components/Icons';

export const NeedsPage: React.FC = () => {
  const { state, navigate } = useKaryaLab();
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CategoryId>('all');
  const [reportTarget, setReportTarget] = useState<{ id: string; label: string } | null>(null);

  const publishedNeeds = useMemo(
    () => state.partnerNeeds.filter((n) => n.status === 'Published'),
    [state.partnerNeeds]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publishedNeeds.filter((n) => {
      if (categoryFilter !== 'all' && n.categoryId !== categoryFilter) return false;
      if (!q) return true;
      return `${n.title} ${n.problemStatement} ${n.partnerName} ${n.requiredCapabilities.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [publishedNeeds, query, categoryFilter]);

  return (
    <div className="w-full">
      {/* Editorial Hero */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-12 sm:pb-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-3xl space-y-4">
            <span className="vlt-eyebrow">Kebutuhan Mitra</span>
            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-medium leading-[1.12] tracking-[-0.035em] text-balance">
              Daftar Kebutuhan Mitra Terverifikasi
            </h1>
            <p className="text-sm sm:text-base lg:text-lg leading-relaxed max-w-2xl" style={{ color: 'var(--ink-secondary)' }}>
              Hanya mitra berstatus Verified yang dapat mengajukan kebutuhan. Setiap kebutuhan menjelaskan masalah
              operasional dan hasil yang diharapkan tanpa memaksakan teknologi tertentu.
            </p>
          </div>

          <div className="flex items-center gap-8 shrink-0">
            <div>
              <div className="font-display tabular-nums text-3xl sm:text-4xl font-medium" style={{ color: 'var(--brand-crimson)' }}>
                {publishedNeeds.length}
              </div>
              <div className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                Kebutuhan Aktif
              </div>
            </div>
            <div className="h-10 w-px" style={{ backgroundColor: 'var(--border-subtle)' }} />
            <div>
              <div className="font-display tabular-nums text-3xl sm:text-4xl font-medium" style={{ color: 'var(--brand-teal)' }}>
                100%
              </div>
              <div className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                Mitra Verified
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Soft Linen Filter Strip */}
      <section className="vlt-soft-band py-8 border-y" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4">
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
            <div className="md:col-span-8">
              <label htmlFor="needs-search" className="block text-xs font-semibold mb-1.5">
                Cari masalah, sektor UMKM, atau kemampuan dibutuhkan
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--ink-secondary)' }}>
                  <SearchIcon />
                </span>
                <input
                  id="needs-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Contoh: stok, antrean kantin, kualitas air, gula semut..."
                  className="field-input !pl-9"
                />
              </div>
            </div>
            <div className="md:col-span-4">
              <label htmlFor="needs-category" className="block text-xs font-semibold mb-1.5">
                Kategori Solusi
              </label>
              <select
                id="needs-category"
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
          </div>
        </div>
      </section>

      {/* Needs Cards */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        {filtered.length === 0 ? (
          <div className="surface-card p-10 text-center space-y-3">
            <h2 className="text-xl font-medium">Tidak ada kebutuhan mitra yang cocok</h2>
            <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Ubah kategori atau bersihkan kata kunci pencarian untuk melihat seluruh kebutuhan aktif.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategoryFilter('all');
              }}
              className="btn-primary text-sm"
            >
              Tampilkan Semua Kebutuhan
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {filtered.map((need) => {
              const photo = getNeedPhoto(need.title, need.categoryId);
              return (
                <article
                  key={need.id}
                  className="group surface-card p-5 sm:p-7 flex flex-col lg:flex-row gap-6"
                >
                  <div
                    className="w-full lg:w-72 h-48 lg:h-auto lg:min-h-[220px] rounded-xl border overflow-hidden relative shrink-0"
                    style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
                  >
                    <img
                      src={photo.src}
                      alt={`Foto konteks kebutuhan ${need.title}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(22, 21, 19, 0.04) 45%, rgba(22, 21, 19, 0.72) 100%)',
                      }}
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute bottom-3 left-3 text-xs font-medium px-2.5 py-1 rounded-full backdrop-blur-md border"
                      style={{
                        backgroundColor: 'rgba(22, 21, 19, 0.76)',
                        borderColor: 'rgba(245, 243, 238, 0.16)',
                        color: '#f5f3ee',
                      }}
                      aria-hidden="true"
                    >
                      {photo.label}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-5">
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="folio-pill-blue text-xs font-medium px-2.5 py-0.5 rounded-full">
                              {getCategoryById(need.categoryId).name}
                            </span>
                            <StatusTag label={`Prioritas ${need.priority}`} tone={need.priority === 'Tinggi' ? 'crimson' : 'ochre'} />
                            <StatusTag label={`Min. RL${need.minReadinessLevel}`} tone="neutral" />
                          </div>
                          <h2 className="text-xl sm:text-2xl font-medium leading-snug">{need.title}</h2>
                          <p className="text-xs sm:text-sm" style={{ color: 'var(--ink-secondary)' }}>
                            {need.partnerName} · {need.partnerLocation} · Estimasi: {need.estimatedTimeline}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => navigate('matchmaker', { needId: need.id })}
                            className="btn-primary text-sm"
                          >
                            Cocokkan di Matchmaker &#8599;
                          </button>
                          <button
                            type="button"
                            onClick={() => setReportTarget({ id: need.id, label: need.title })}
                            className="btn-secondary !px-3"
                            aria-label={`Laporkan kebutuhan ${need.title}`}
                            title="Laporkan kebutuhan"
                          >
                            <FlagIcon />
                          </button>
                        </div>
                      </div>

                      <div
                        className="grid grid-cols-1 md:grid-cols-2 gap-5 rounded-xl p-4 sm:p-5 border text-sm"
                        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
                      >
                        <div className="space-y-1.5">
                          <h3 className="font-display font-medium text-sm">Permasalahan &amp; Dampak</h3>
                          <p className="leading-relaxed text-xs sm:text-sm" style={{ color: 'var(--ink-secondary)' }}>
                            {need.problemStatement}
                          </p>
                          <p className="text-xs pt-1" style={{ color: 'var(--ink-secondary)' }}>
                            <strong style={{ color: 'var(--ink-primary)' }}>Dampak:</strong> {need.businessImpact}
                          </p>
                        </div>
                        <div className="space-y-2">
                          <h3 className="font-display font-medium text-sm">Hasil yang Diharapkan &amp; Kemampuan</h3>
                          <p className="leading-relaxed text-xs sm:text-sm" style={{ color: 'var(--ink-secondary)' }}>
                            {need.expectedOutcome}
                          </p>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {need.requiredCapabilities.map((cap) => (
                              <span
                                key={cap}
                                className="rounded-full px-2.5 py-0.5 text-xs border"
                                style={{
                                  backgroundColor: 'var(--bg-surface)',
                                  borderColor: 'var(--border-subtle)',
                                  color: 'var(--ink-primary)',
                                }}
                              >
                                {cap}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ReportModal
        open={reportTarget !== null}
        onClose={() => setReportTarget(null)}
        targetType="need"
        targetId={reportTarget?.id ?? ''}
        targetLabel={reportTarget?.label ?? ''}
      />
    </div>
  );
};

export const PartnersPage: React.FC = () => {
  const { state, navigate } = useKaryaLab();
  const verifiedPartners = state.partners.filter((p) => p.verificationStatus === 'Verified');

  return (
    <div className="w-full">
      {/* Editorial Hero */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-12 sm:pb-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-3xl space-y-4">
            <span className="vlt-eyebrow">Direktori Mitra</span>
            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-medium leading-[1.12] tracking-[-0.035em] text-balance">
              Direktori Mitra Terverifikasi
            </h1>
            <p className="text-sm sm:text-base lg:text-lg leading-relaxed max-w-2xl" style={{ color: 'var(--ink-secondary)' }}>
              Menampilkan organisasi UMKM dan industri lokal yang telah melewati verifikasi dasar KaryaLab. Status
              Verified menjelaskan cakupan pemeriksaan yang dilakukan dan bukan jaminan hukum menyeluruh.
            </p>
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <div>
              <div className="font-display tabular-nums text-3xl sm:text-4xl font-medium" style={{ color: 'var(--brand-crimson)' }}>
                {verifiedPartners.length}
              </div>
              <div className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                Mitra Verified
              </div>
            </div>
            <button type="button" onClick={() => navigate('register')} className="btn-primary text-sm">
              Daftar sebagai Mitra &#8599;
            </button>
          </div>
        </div>
      </section>

      {/* Warm Charcoal Partner Showcase Grid */}
      <section className="vlt-dark-band py-16 sm:py-24">
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {verifiedPartners.length === 0 ? (
            <div className="vlt-dark-card rounded-2xl p-10 text-center space-y-2">
              <h2 className="text-xl font-medium">Belum ada mitra terverifikasi</h2>
              <p className="text-sm" style={{ color: 'var(--ink-dark-secondary)' }}>
                Organisasi pendaftar akan tampil di sini setelah disetujui Partner Verifier.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {verifiedPartners.map((partner) => {
                const needCount = state.partnerNeeds.filter(
                  (n) => n.partnerId === partner.id && n.status === 'Published'
                ).length;
                const photo = getPartnerPhoto(partner.name, partner.sector);
                return (
                  <article
                    key={partner.id}
                    className="group vlt-dark-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-4">
                      <div
                        className="h-44 w-full rounded-xl border overflow-hidden relative"
                        style={{ borderColor: 'rgba(245, 243, 238, 0.1)' }}
                      >
                        <img
                          src={photo.src}
                          alt={`Foto sektor usaha ${partner.name}`}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                        />
                        <div
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background:
                              'linear-gradient(180deg, rgba(22, 21, 19, 0.04) 45%, rgba(22, 21, 19, 0.72) 100%)',
                          }}
                          aria-hidden="true"
                        />
                        <span
                          className="pointer-events-none absolute bottom-3 left-3 text-xs font-medium px-2.5 py-1 rounded-full backdrop-blur-md border"
                          style={{
                            backgroundColor: 'rgba(22, 21, 19, 0.78)',
                            borderColor: 'rgba(245, 243, 238, 0.16)',
                            color: '#f5f3ee',
                          }}
                          aria-hidden="true"
                        >
                          {partner.location}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className="px-2.5 py-0.5 rounded-full font-medium border"
                          style={{
                            backgroundColor: 'rgba(132, 197, 173, 0.14)',
                            borderColor: 'rgba(132, 197, 173, 0.28)',
                            color: 'var(--sage-on-dark)',
                          }}
                        >
                          Verified Partner
                        </span>
                        <span style={{ color: 'var(--ink-dark-faint)' }}>{partner.sector}</span>
                      </div>

                      <div className="space-y-1">
                        <h2 className="text-xl font-medium leading-snug">{partner.name}</h2>
                        <p className="text-xs" style={{ color: 'var(--ink-dark-faint)' }}>
                          Perwakilan: {partner.representativeName} ({partner.representativeRole})
                        </p>
                      </div>

                      <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--ink-dark-secondary)' }}>
                        {partner.description}
                      </p>

                      <div
                        className="rounded-xl p-3.5 text-xs space-y-1 border"
                        style={{
                          backgroundColor: 'rgba(245, 243, 238, 0.04)',
                          borderColor: 'rgba(245, 243, 238, 0.09)',
                        }}
                      >
                        <p className="font-medium flex items-center gap-1.5" style={{ color: 'var(--ink-dark-primary)' }}>
                          <ShieldCheckIcon className="w-3.5 h-3.5" />
                          <span>Cakupan Verifikasi</span>
                        </p>
                        <p style={{ color: 'var(--ink-dark-secondary)' }}>{partner.verificationScopeNote}</p>
                      </div>
                    </div>

                    <div
                      className="flex items-center justify-between pt-4 border-t text-xs"
                      style={{ borderColor: 'rgba(245, 243, 238, 0.1)' }}
                    >
                      <span className="font-mono-code font-medium" style={{ color: 'var(--ink-dark-secondary)' }}>
                        {needCount} kebutuhan aktif
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate('needs')}
                        className="vlt-arrow-link inline-flex items-center gap-1 font-semibold cursor-pointer hover:underline"
                        style={{ color: 'var(--accent-on-dark)' }}
                      >
                        <span>Lihat Kebutuhan</span>
                        <span className="vlt-arrow" aria-hidden="true">&#8599;</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
