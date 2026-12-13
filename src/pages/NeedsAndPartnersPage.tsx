import React, { useMemo, useState } from 'react';
import { useKaryaLab } from '../store/KaryaLabContext';
import { CATEGORIES, getCategoryById } from '../domain/readiness';
import type { CategoryId } from '../domain/types';
import { StatusTag } from '../components/ReadinessMeter';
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
    <div className="space-y-8 pb-16 pt-6">
      <div className="border-b pb-5" style={{ borderColor: 'var(--border-subtle)' }}>
        <h1 className="font-serif-display text-3xl sm:text-4xl">Daftar Kebutuhan Mitra Terverifikasi</h1>
        <p className="text-sm sm:text-base mt-1.5 max-w-3xl" style={{ color: 'var(--ink-secondary)' }}>
          Hanya mitra berstatus Verified yang dapat mengajukan kebutuhan. Setiap kebutuhan menjelaskan masalah operasional dan
          hasil yang diharapkan tanpa memaksakan teknologi tertentu, serta telah melewati moderasi Admin.
        </p>
      </div>

      <div className="surface-card p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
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
              placeholder="Contoh: stok, antrean kantin, suhu pengeringan, keamanan Wi-Fi..."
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

      {filtered.length === 0 ? (
        <div className="surface-card p-8 text-center space-y-3">
          <h2 className="text-lg font-bold">Tidak ada kebutuhan mitra yang cocok</h2>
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
        <div className="space-y-4">
          {filtered.map((need) => (
            <article key={need.id} className="surface-card p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusTag label={getCategoryById(need.categoryId).name} tone="teal" />
                    <StatusTag label={`Prioritas ${need.priority}`} tone={need.priority === 'Tinggi' ? 'crimson' : 'ochre'} />
                    <StatusTag label={`Min. RL${need.minReadinessLevel}`} tone="neutral" />
                  </div>
                  <h2 className="text-xl font-bold">{need.title}</h2>
                  <p className="text-sm font-medium" style={{ color: 'var(--ink-secondary)' }}>
                    {need.partnerName} | {need.partnerLocation} | Estimasi waktu: {need.estimatedTimeline}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('matchmaker', { needId: need.id })}
                    className="btn-teal text-sm"
                  >
                    Cocokkan di Matchmaker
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <h3 className="font-bold">Permasalahan & Dampak</h3>
                  <p className="mt-1 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {need.problemStatement}
                  </p>
                  <p className="mt-1.5 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                    <strong style={{ color: 'var(--ink-primary)' }}>Dampak:</strong> {need.businessImpact}
                  </p>
                </div>
                <div>
                  <h3 className="font-bold">Hasil yang Diharapkan & Kemampuan</h3>
                  <p className="mt-1 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {need.expectedOutcome}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {need.requiredCapabilities.map((cap) => (
                      <span
                        key={cap}
                        className="rounded px-2 py-0.5 text-xs border"
                        style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
                      >
                        {cap}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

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
    <div className="space-y-8 pb-16 pt-6">
      <div className="border-b pb-5" style={{ borderColor: 'var(--border-subtle)' }}>
        <h1 className="font-serif-display text-3xl sm:text-4xl">Direktori Mitra Terverifikasi</h1>
        <p className="text-sm sm:text-base mt-1.5 max-w-3xl" style={{ color: 'var(--ink-secondary)' }}>
          Menampilkan organisasi UMKM dan industri yang telah melewati verifikasi dasar KaryaLab. Status Verified menjelaskan
          cakupan pemeriksaan yang dilakukan dan bukan merupakan jaminan hukum menyeluruh.
        </p>
      </div>

      {verifiedPartners.length === 0 ? (
        <div className="surface-card p-8 text-center space-y-2">
          <h2 className="text-lg font-bold">Belum ada mitra terverifikasi</h2>
          <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
            Organisasi pendaftar akan tampil di sini setelah disetujui Partner Verifier.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {verifiedPartners.map((partner) => {
            const needCount = state.partnerNeeds.filter(
              (n) => n.partnerId === partner.id && n.status === 'Published'
            ).length;
            return (
              <article key={partner.id} className="surface-card p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <StatusTag label="Verified Partner" tone="teal" />
                    <span className="text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
                      {partner.sector}
                    </span>
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">{partner.name}</h2>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
                      {partner.location} | Perwakilan: {partner.representativeName} ({partner.representativeRole})
                    </p>
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {partner.description}
                  </p>
                  <div className="surface-subtle p-3 text-xs space-y-1">
                    <p className="font-semibold flex items-center gap-1.5">
                      <ShieldCheckIcon className="w-3.5 h-3.5" />
                      <span>Cakupan Verifikasi</span>
                    </p>
                    <p style={{ color: 'var(--ink-secondary)' }}>{partner.verificationScopeNote}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                  <span style={{ color: 'var(--ink-secondary)' }}>{needCount} kebutuhan aktif</span>
                  <button
                    type="button"
                    onClick={() => navigate('needs')}
                    className="btn-secondary text-xs !min-h-[44px]"
                  >
                    Lihat Kebutuhan
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
