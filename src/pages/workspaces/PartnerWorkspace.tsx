import React, { useState } from 'react';
import { useKaryaLab } from '../../store/KaryaLabContext';
import { CATEGORIES, getCategoryById, PERMISSION_SCOPE_LABELS, READINESS_LEVELS } from '../../domain/readiness';
import { canPartnerSubmitNeedOrCollaboration } from '../../domain/guards';
import type { CategoryId, ReadinessLevel } from '../../domain/types';
import { StatusTag } from '../../components/ReadinessMeter';

export const PartnerWorkspace: React.FC = () => {
  const {
    state,
    activePartnerId,
    setActivePartnerId,
    createPartnerNeed,
    navigate,
  } = useKaryaLab();

  const partner = state.partners.find((p) => p.id === activePartnerId) ?? state.partners[0];
  const partnerGuard = canPartnerSubmitNeedOrCollaboration(partner);

  const [tab, setTab] = useState<'needs' | 'collaborations'>('needs');
  const [banner, setBanner] = useState<{ ok: boolean; message: string } | null>(null);

  // Form Kebutuhan Mitra (problem-first per Partner-Flow.md)
  const [title, setTitle] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [currentCondition, setCurrentCondition] = useState('');
  const [businessImpact, setBusinessImpact] = useState('');
  const [expectedOutcome, setExpectedOutcome] = useState('');
  const [capabilitiesText, setCapabilitiesText] = useState('');
  const [categoryId, setCategoryId] = useState<CategoryId>('software');
  const [targetUsers, setTargetUsers] = useState('');
  const [priority, setPriority] = useState<'Tinggi' | 'Sedang' | 'Rendah'>('Tinggi');
  const [timeline, setTimeline] = useState('2 bulan');
  const [techPrefText, setTechPrefText] = useState('');
  const [minRL, setMinRL] = useState<ReadinessLevel>(4);
  const [collabReadiness, setCollabReadiness] = useState('Siap berdiskusi dan menguji solusi bersama guru pendamping.');

  const myNeeds = state.partnerNeeds.filter((n) => n.partnerId === partner.id);
  const myCollabs = state.collaborations.filter((c) => c.partnerId === partner.id);

  const handleSubmitNeed = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createPartnerNeed({
      title,
      problemStatement,
      currentCondition,
      businessImpact,
      expectedOutcome,
      requiredCapabilities: capabilitiesText.split(',').map((s) => s.trim()),
      categoryId,
      targetUsers,
      priority,
      estimatedTimeline: timeline,
      preferredTechnologies: techPrefText.split(',').map((s) => s.trim()),
      minReadinessLevel: minRL,
      collaborationReadiness: collabReadiness,
    });
    setBanner(res);
    if (res.ok) {
      setTitle('');
      setProblemStatement('');
      setCurrentCondition('');
      setBusinessImpact('');
      setExpectedOutcome('');
      setCapabilitiesText('');
      setTargetUsers('');
      setTechPrefText('');
    }
  };

  return (
    <div className="space-y-6 pb-16 pt-6">
      <section className="surface-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold">Dashboard Mitra UMKM & Industri</h1>
            <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Ajukan kebutuhan bisnis berbasis masalah, temukan karya siswa lewat Matchmaker, dan pantau status kolaborasi.
            </p>
          </div>
          <div className="w-full sm:w-auto min-w-[280px]">
            <label htmlFor="partner-actor-select" className="block text-xs font-semibold mb-1">
              Organisasi Mitra Aktif (Simulasi Demo)
            </label>
            <select
              id="partner-actor-select"
              value={partner.id}
              onChange={(e) => {
                setActivePartnerId(e.target.value);
                setBanner(null);
              }}
              className="field-input text-sm"
            >
              {state.partners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} [{p.verificationStatus}]
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Akun vs Status Organisasi terpisah */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <StatusTag
            label={`Status Akun: ${partner.accountStatus}`}
            tone={partner.accountStatus === 'Active' ? 'teal' : 'crimson'}
          />
          <StatusTag
            label={`Status Organisasi: ${partner.verificationStatus}`}
            tone={
              partner.verificationStatus === 'Verified'
                ? 'teal'
                : partner.verificationStatus === 'Rejected' || partner.verificationStatus === 'Suspended'
                  ? 'crimson'
                  : 'ochre'
            }
          />
          <span className="text-xs ml-auto" style={{ color: 'var(--ink-secondary)' }}>
            {partner.sector} | {partner.location}
          </span>
        </div>

        {!partnerGuard.allowed && (
          <div
            role="alert"
            className="rounded border p-4 text-sm space-y-1"
            style={{ backgroundColor: 'var(--brand-crimson-soft)', borderColor: 'var(--brand-crimson)' }}
          >
            <p className="font-bold">Fitur Kebutuhan Publik & Kolaborasi Terkunci</p>
            <p>{partnerGuard.reason}</p>
            <p className="text-xs">
              Tip demo: Beralih ke peran <strong>Platform Admin</strong> untuk memverifikasi organisasi ini, lalu kembali ke sini.
            </p>
          </div>
        )}
      </section>

      {banner && (
        <div
          role="status"
          className="rounded-lg border p-4 text-sm font-medium flex items-center justify-between gap-3"
          style={{
            backgroundColor: banner.ok ? 'var(--brand-teal-soft)' : 'var(--brand-crimson-soft)',
            borderColor: banner.ok ? 'var(--brand-teal)' : 'var(--brand-crimson)',
          }}
        >
          <span>{banner.message}</span>
          <button type="button" onClick={() => setBanner(null)} className="btn-secondary !min-h-[44px] text-xs">
            Tutup
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Menu ruang kerja mitra">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'needs'}
          onClick={() => setTab('needs')}
          className={tab === 'needs' ? 'btn-teal text-sm' : 'btn-secondary text-sm'}
        >
          Kebutuhan Organisasi ({myNeeds.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'collaborations'}
          onClick={() => setTab('collaborations')}
          className={tab === 'collaborations' ? 'btn-teal text-sm' : 'btn-secondary text-sm'}
        >
          Permintaan Kolaborasi ({myCollabs.length})
        </button>
        <button type="button" onClick={() => navigate('matchmaker')} className="btn-secondary text-sm">
          Buka Matchmaker
        </button>
      </div>

      {tab === 'needs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSubmitNeed} className="lg:col-span-6 surface-card p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold">Ajukan Kebutuhan Baru</h2>
              <p className="text-xs mt-1" style={{ color: 'var(--ink-secondary)' }}>
                Jelaskan permasalahan bisnis dan hasil yang diharapkan. Preferensi teknologi bersifat opsional agar siswa dapat
                mengusulkan solusi lintas disiplin.
              </p>
            </div>

            <div>
              <label htmlFor="need-title" className="block text-xs font-semibold mb-1">
                Judul Kebutuhan
              </label>
              <input
                id="need-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Pencatatan Pesanan Grosir & Stok Kemasan"
                className="field-input text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="need-cat" className="block text-xs font-semibold mb-1">
                  Kategori Solusi
                </label>
                <select
                  id="need-cat"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value as CategoryId)}
                  className="field-input text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="need-rl" className="block text-xs font-semibold mb-1">
                  Minimum Readiness Diharapkan
                </label>
                <select
                  id="need-rl"
                  value={minRL}
                  onChange={(e) => setMinRL(Number(e.target.value) as ReadinessLevel)}
                  className="field-input text-sm"
                >
                  {READINESS_LEVELS.map((r) => (
                    <option key={r.level} value={r.level}>
                      {r.code}: {r.shortTitle}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="need-prob" className="block text-xs font-semibold mb-1">
                Permasalahan yang Dihadapi
              </label>
              <textarea
                id="need-prob"
                rows={3}
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="Ceritakan kendala operasional yang terjadi saat ini..."
                className="field-input text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="need-curr" className="block text-xs font-semibold mb-1">
                  Kondisi Saat Ini
                </label>
                <input
                  id="need-curr"
                  type="text"
                  value={currentCondition}
                  onChange={(e) => setCurrentCondition(e.target.value)}
                  placeholder="Contoh: Masih dicatat manual di kertas"
                  className="field-input text-sm"
                />
              </div>
              <div>
                <label htmlFor="need-imp" className="block text-xs font-semibold mb-1">
                  Dampak Masalah
                </label>
                <input
                  id="need-imp"
                  type="text"
                  value={businessImpact}
                  onChange={(e) => setBusinessImpact(e.target.value)}
                  placeholder="Contoh: Sering salah hitung stok bahan"
                  className="field-input text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="need-out" className="block text-xs font-semibold mb-1">
                Hasil yang Diharapkan
              </label>
              <input
                id="need-out"
                type="text"
                value={expectedOutcome}
                onChange={(e) => setExpectedOutcome(e.target.value)}
                placeholder="Contoh: Rekap stok harian selesai dalam 5 menit"
                className="field-input text-sm"
              />
            </div>

            <div>
              <label htmlFor="need-caps" className="block text-xs font-semibold mb-1">
                Kemampuan / Fitur yang Diperlukan (pisahkan koma)
              </label>
              <input
                id="need-caps"
                type="text"
                value={capabilitiesText}
                onChange={(e) => setCapabilitiesText(e.target.value)}
                placeholder="pencatatan stok, laporan harian, peringatan batas minimum"
                className="field-input text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="need-users" className="block text-xs font-semibold mb-1">
                  Target Pengguna
                </label>
                <input
                  id="need-users"
                  type="text"
                  value={targetUsers}
                  onChange={(e) => setTargetUsers(e.target.value)}
                  placeholder="Pengelola usaha"
                  className="field-input text-sm"
                />
              </div>
              <div>
                <label htmlFor="need-prio" className="block text-xs font-semibold mb-1">
                  Prioritas
                </label>
                <select
                  id="need-prio"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'Tinggi' | 'Sedang' | 'Rendah')}
                  className="field-input text-sm"
                >
                  <option value="Tinggi">Tinggi</option>
                  <option value="Sedang">Sedang</option>
                  <option value="Rendah">Rendah</option>
                </select>
              </div>
              <div>
                <label htmlFor="need-time" className="block text-xs font-semibold mb-1">
                  Estimasi Waktu
                </label>
                <input
                  id="need-time"
                  type="text"
                  value={timeline}
                  onChange={(e) => setTimeline(e.target.value)}
                  className="field-input text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="need-tech" className="block text-xs font-semibold mb-1">
                Preferensi Teknologi (Opsional, kosongkan jika bebas)
              </label>
              <input
                id="need-tech"
                type="text"
                value={techPrefText}
                onChange={(e) => setTechPrefText(e.target.value)}
                placeholder="Biarkan kosong jika terbuka terhadap solusi apa pun"
                className="field-input text-sm"
              />
            </div>

            <div>
              <label htmlFor="need-ready" className="block text-xs font-semibold mb-1">
                Kesiapan Pendampingan & Kolaborasi
              </label>
              <input
                id="need-ready"
                type="text"
                value={collabReadiness}
                onChange={(e) => setCollabReadiness(e.target.value)}
                className="field-input text-sm"
              />
            </div>

            <button type="submit" className="btn-teal w-full text-sm">
              Kirim Kebutuhan ke Moderasi Admin
            </button>
          </form>

          <div className="lg:col-span-6 space-y-3">
            <h2 className="text-lg font-bold">Kebutuhan Organisasi Anda ({myNeeds.length})</h2>
            {myNeeds.length === 0 ? (
              <div className="surface-card p-6 text-sm" style={{ color: 'var(--ink-secondary)' }}>
                Organisasi ini belum mengajukan kebutuhan bisnis.
              </div>
            ) : (
              myNeeds.map((need) => (
                <article key={need.id} className="surface-card p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <StatusTag
                        label={need.status}
                        tone={need.status === 'Published' ? 'teal' : need.status === 'Rejected' ? 'crimson' : 'ochre'}
                      />
                      <StatusTag label={getCategoryById(need.categoryId).name} tone="neutral" />
                    </div>
                    {need.status === 'Published' && (
                      <button
                        type="button"
                        onClick={() => navigate('matchmaker', { needId: need.id })}
                        className="btn-secondary text-xs !min-h-[44px]"
                      >
                        Lihat Rekomendasi Karya
                      </button>
                    )}
                  </div>
                  <h3 className="text-base font-bold">{need.title}</h3>
                  <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                    {need.problemStatement}
                  </p>
                  {need.moderationNote && (
                    <p className="text-xs rounded p-2.5 border" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
                      <strong>Catatan Admin:</strong> {need.moderationNote}
                    </p>
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'collaborations' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Riwayat Permintaan Kolaborasi ({myCollabs.length})</h2>
            <button type="button" onClick={() => navigate('catalog')} className="btn-primary text-sm">
              Cari Karya di Katalog
            </button>
          </div>

          {myCollabs.length === 0 ? (
            <div className="surface-card p-8 text-center space-y-2">
              <p className="font-bold">Belum ada permintaan kolaborasi dari organisasi ini</p>
              <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                Buka Matchmaker atau Detail Karya untuk mengirim permintaan Project Interest, Testing, atau Implementation.
              </p>
            </div>
          ) : (
            myCollabs.map((collab) => (
              <article key={collab.id} className="surface-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap gap-2 mb-1">
                      <StatusTag label={collab.type} tone="neutral" />
                      <StatusTag
                        label={`Status: ${collab.status}`}
                        tone={
                          collab.status === 'Authorized' || collab.status === 'In Progress' || collab.status === 'Completed'
                            ? 'teal'
                            : collab.status === 'Declined'
                              ? 'crimson'
                              : 'ochre'
                        }
                      />
                    </div>
                    <h3 className="text-lg font-bold">{collab.projectTitle}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('project_detail', { projectId: collab.projectId })}
                    className="btn-secondary text-xs"
                  >
                    Lihat Karya
                  </button>
                </div>

                <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                  {collab.scopeDescription}
                </p>

                {collab.consents.length > 0 ? (
                  <div className="rounded border p-3 text-xs space-y-1" style={{ backgroundColor: 'var(--brand-teal-soft)', borderColor: 'var(--brand-teal)' }}>
                    <p className="font-bold">Consent Record Aktif:</p>
                    {collab.consents.map((cn) => (
                      <p key={cn.id}>
                        {cn.termsVersion}: {cn.grantedPermissions.map((p) => PERMISSION_SCOPE_LABELS[p].label).join(', ')} (berlaku s.d. {cn.expiresAt}){cn.revoked ? ' [DICABUT]' : ''}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                    Belum ada Consent Record aktif. Akses source code, modifikasi, atau penggunaan komersial belum diberikan.
                  </p>
                )}
              </article>
            ))
          )}
        </section>
      )}
    </div>
  );
};
