import React, { useState } from 'react';
import { useKaryaLab } from '../store/KaryaLabContext';
import { getCategoryById, PERMISSION_SCOPE_LABELS, READINESS_DISCLAIMER } from '../domain/readiness';
import { canPartnerSubmitNeedOrCollaboration } from '../domain/guards';
import type { CollaborationType, PermissionScope } from '../domain/types';
import { ReadinessMeter, StatusTag } from '../components/ReadinessMeter';
import { ReportModal } from '../components/ReportModal';
import { FlagIcon, ShieldCheckIcon } from '../components/Icons';

export const ProjectDetailPage: React.FC = () => {
  const {
    state,
    selectedProjectId,
    navigate,
    role,
    setRole,
    activePartnerId,
    createCollaborationRequest,
  } = useKaryaLab();

  const project =
    state.projects.find((p) => p.id === selectedProjectId) ??
    state.projects.find((p) => p.status === 'Published');

  const [showCollabForm, setShowCollabForm] = useState(false);
  const [collabType, setCollabType] = useState<CollaborationType>('Testing & Validation');
  const [scopeDescription, setScopeDescription] = useState('');
  const [duration, setDuration] = useState('30 hari kalender');
  const [commercialTransparency, setCommercialTransparency] = useState(
    'Non-komersial untuk evaluasi terbatas. Tidak meminta pengalihan hak cipta atau kontak pribadi siswa.'
  );
  const [requestedPerms, setRequestedPerms] = useState<PermissionScope[]>(['demo_access', 'testing']);
  const [collabFeedback, setCollabFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [reportOpen, setReportOpen] = useState(false);

  if (!project) {
    return (
      <div className="py-12 surface-card p-8 text-center space-y-3 my-8">
        <h1 className="text-2xl font-bold">Karya tidak ditemukan</h1>
        <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
          Karya yang Anda cari belum dipublikasikan atau tidak tersedia.
        </p>
        <button type="button" onClick={() => navigate('catalog')} className="btn-primary text-sm">
          Kembali ke Katalog Karya
        </button>
      </div>
    );
  }

  const category = getCategoryById(project.categoryId);
  const activePartner = state.partners.find((p) => p.id === activePartnerId);
  const partnerGuard = activePartner
    ? canPartnerSubmitNeedOrCollaboration(activePartner)
    : { allowed: false, reason: 'Pilih peran Mitra Terverifikasi untuk mengirim permintaan kolaborasi.' };

  const confirmedContributors = project.contributors.filter((c) => c.confirmedByContributor);

  const togglePerm = (perm: PermissionScope) => {
    setRequestedPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleCollabSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await createCollaborationRequest({
      projectId: project.id,
      type: collabType,
      scopeDescription,
      duration,
      commercialTransparency,
      requestedPermissions: requestedPerms,
    });
    setCollabFeedback(res);
    if (res.ok) {
      setScopeDescription('');
    }
  };

  return (
    <div className="space-y-8 pb-16 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => navigate('catalog')} className="btn-secondary text-sm">
          Kembali ke Katalog Karya
        </button>
        <button
          type="button"
          onClick={() => setReportOpen(true)}
          className="btn-secondary text-sm"
        >
          <FlagIcon />
          <span>Laporkan Konten / Keselamatan</span>
        </button>
      </div>

      {/* Header Karya */}
      <section className="surface-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusTag label={category.name} tone="teal" />
          <StatusTag label={`${project.major} (${project.year})`} tone="neutral" />
          <StatusTag label={`Status Karya: ${project.status}`} tone={project.status === 'Published' ? 'teal' : 'ochre'} />
          <StatusTag
            label={
              project.ownershipType === 'team'
                ? project.ownerTeamType === 'permanent'
                  ? 'Permanent Team'
                  : 'Flexible Project Team'
                : 'Karya Individu'
            }
            tone="neutral"
          />
          {project.isDemoSample && <StatusTag label="Data Contoh Prototipe" tone="neutral" />}
        </div>

        <div>
          <h1 className="font-serif-display text-3xl sm:text-4xl">{project.title}</h1>
          <p className="text-base sm:text-lg mt-2 max-w-3xl" style={{ color: 'var(--ink-secondary)' }}>
            {project.tagline}
          </p>
        </div>

        <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <ReadinessMeter
            selfLevel={project.selfReadinessLevel}
            verifiedLevel={project.verifiedReadinessLevel}
          />
          <p className="text-xs mt-3" style={{ color: 'var(--ink-secondary)' }}>
            {READINESS_DISCLAIMER}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri: Substansi, Bukti Readiness, Kontributor, dan IP */}
        <div className="lg:col-span-8 space-y-6">
          <section className="surface-card p-6 space-y-5">
            <h2 className="text-xl font-bold">Ringkasan Masalah, Solusi, dan Bukti</h2>
            <dl className="space-y-4 text-sm sm:text-base">
              <div>
                <dt className="font-bold">Masalah yang Diselesaikan</dt>
                <dd className="mt-1 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {project.problemStatement}
                </dd>
              </div>
              <div>
                <dt className="font-bold">Solusi yang Dibangun</dt>
                <dd className="mt-1 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {project.solutionSummary}
                </dd>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <div>
                  <dt className="font-bold text-sm">Pengguna Sasaran</dt>
                  <dd className="mt-1 text-sm" style={{ color: 'var(--ink-secondary)' }}>
                    {project.targetUsers}
                  </dd>
                </div>
                <div>
                  <dt className="font-bold text-sm">Nilai Pembeda</dt>
                  <dd className="mt-1 text-sm" style={{ color: 'var(--ink-secondary)' }}>
                    {project.uniqueValue}
                  </dd>
                </div>
              </div>
              <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <dt className="font-bold text-sm">Dokumentasi & Bukti Kesiapan</dt>
                <dd className="mt-1 text-sm" style={{ color: 'var(--ink-secondary)' }}>
                  {project.documentationSummary}
                </dd>
                <dd className="mt-1 text-sm" style={{ color: 'var(--ink-secondary)' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>Bukti self-assessment siswa:</strong>{' '}
                  {project.selfEvidenceSummary}
                </dd>
                {project.readinessFeedback && (
                  <dd className="mt-2 rounded p-3 text-sm border" style={{ backgroundColor: 'var(--brand-teal-soft)', borderColor: 'var(--brand-teal)' }}>
                    <strong>Catatan Readiness Curator:</strong> {project.readinessFeedback}
                  </dd>
                )}
              </div>
            </dl>

            <div className="pt-2 border-t space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
              <h3 className="text-sm font-bold">Teknologi / Metode</h3>
              <div className="flex flex-wrap gap-2">
                {project.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="font-mono-code rounded px-2.5 py-1 text-xs border"
                    style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
                  >
                    {tech}
                  </span>
                ))}
              </div>
              <p className="text-xs pt-1" style={{ color: 'var(--ink-secondary)' }}>
                Fokus kurasi kategori {category.name}: {category.curatorFocus} (Repository kode tidak diwajibkan untuk semua kategori).
              </p>
            </div>
          </section>

          {/* Riwayat Readiness */}
          <section className="surface-card p-6 space-y-4">
            <h2 className="text-xl font-bold">Riwayat Penilaian Readiness Level</h2>
            <ol className="space-y-3">
              {project.readinessHistory.map((item) => (
                <li
                  key={item.id}
                  className="rounded border p-3.5 text-sm space-y-1"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-subtle)' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">
                      {item.kind === 'curator_verified'
                        ? `Kurator Menetapkan Verified RL${item.level}`
                        : item.kind === 'revision_requested'
                          ? `Kurator Meminta Revisi Bukti (RL${item.level})`
                          : `Self-Assessment Siswa (RL${item.level})`}
                    </span>
                    <span className="font-mono-code text-xs" style={{ color: 'var(--ink-secondary)' }}>
                      {item.rubricVersion} | {item.recordedAt.slice(0, 10)}
                    </span>
                  </div>
                  <p style={{ color: 'var(--ink-secondary)' }}>{item.feedback}</p>
                  <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                    Dicatat oleh: {item.actorName}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          {/* Kontributor & Hak Kekayaan Intelektual */}
          <section className="surface-card p-6 space-y-5">
            <div className="flex items-center gap-2">
              <ShieldCheckIcon className="w-5 h-5" />
              <h2 className="text-xl font-bold">Kepemilikan, Kontributor, dan Hak Karya (IP)</h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'var(--border-strong)' }}>
                    <th className="py-2 pr-3 font-bold">Nama Tampilan</th>
                    <th className="py-2 pr-3 font-bold">Peran Proyek</th>
                    <th className="py-2 pr-3 font-bold">Uraian Kontribusi</th>
                    <th className="py-2 font-bold">Konfirmasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  {confirmedContributors.map((c) => (
                    <tr key={`${c.studentId}-${c.projectRole}`}>
                      <td className="py-2.5 pr-3 font-medium">
                        {c.displayName}
                        <div className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                          {c.major}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">{c.projectRole}</td>
                      <td className="py-2.5 pr-3" style={{ color: 'var(--ink-secondary)' }}>
                        {c.contributionSummary}
                      </td>
                      <td className="py-2.5">
                        <StatusTag label="Terkonfirmasi" tone="teal" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="surface-subtle p-4 space-y-2 text-sm">
              <p>
                <strong>Pernyataan Kepemilikan:</strong> {project.ipDeclaration.ownershipStatement}
              </p>
              <p>
                <strong>Aset Pihak Ketiga & Lisensi Eksternal:</strong> {project.ipDeclaration.thirdPartyAssets}
              </p>
              <p style={{ color: 'var(--ink-secondary)' }}>
                {project.ipDeclaration.defaultRightsNotice} KaryaLab tidak mempublikasikan NIS/NISN, email, maupun nomor telepon siswa.
              </p>
            </div>
          </section>
        </div>

        {/* Kolom Kanan: Aksi Kolaborasi Mitra */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="surface-card p-5 space-y-4">
            <h2 className="text-lg font-bold">Ajukan Kolaborasi pada Karya Ini</h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              Kolaborasi mencakup Project Interest, Custom Project Request, Testing & Validation, serta Implementation & Adoption.
              Persetujuan diskusi terpisah dari izin penggunaan karya.
            </p>

            {role !== 'partner' ? (
              <div className="space-y-3">
                <p className="text-xs rounded p-3 border" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
                  Saat ini Anda masuk sebagai peran <strong>{role}</strong>. Beralih ke peran Mitra untuk menguji pengiriman permintaan kolaborasi.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRole('partner');
                    setShowCollabForm(true);
                  }}
                  className="btn-teal w-full text-sm"
                >
                  Masuk sebagai Mitra & Ajukan Kolaborasi
                </button>
              </div>
            ) : !partnerGuard.allowed ? (
              <div
                role="alert"
                className="rounded border p-3.5 text-sm space-y-2"
                style={{ backgroundColor: 'var(--brand-crimson-soft)', borderColor: 'var(--brand-crimson)' }}
              >
                <p className="font-bold">Akses Kolaborasi Dibatasi</p>
                <p>{partnerGuard.reason}</p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                  Mitra aktif terverifikasi: <strong style={{ color: 'var(--ink-primary)' }}>{activePartner?.name}</strong>
                </p>
                {!showCollabForm ? (
                  <button
                    type="button"
                    onClick={() => setShowCollabForm(true)}
                    className="btn-primary w-full text-sm"
                  >
                    Buka Formulir Permintaan Kolaborasi
                  </button>
                ) : (
                  <form onSubmit={handleCollabSubmit} className="space-y-3.5 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                    <div>
                      <label htmlFor="collab-type" className="block text-xs font-semibold mb-1">
                        Jenis Kolaborasi
                      </label>
                      <select
                        id="collab-type"
                        value={collabType}
                        onChange={(e) => setCollabType(e.target.value as CollaborationType)}
                        className="field-input text-sm"
                      >
                        <option value="Project Interest">Project Interest (Ketertarikan Karya)</option>
                        <option value="Custom Project Request">Custom Project Request (Solusi Baru)</option>
                        <option value="Testing & Validation">Testing & Validation (Uji Coba)</option>
                        <option value="Implementation & Adoption">Implementation & Adoption (Penerapan)</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="collab-scope" className="block text-xs font-semibold mb-1">
                        Tujuan & Ruang Lingkup
                      </label>
                      <textarea
                        id="collab-scope"
                        rows={3}
                        value={scopeDescription}
                        onChange={(e) => setScopeDescription(e.target.value)}
                        placeholder="Jelaskan ruang lingkup uji coba atau diskusi yang diajukan..."
                        className="field-input text-sm"
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="collab-duration" className="block text-xs font-semibold mb-1">
                        Perkiraan Durasi
                      </label>
                      <input
                        id="collab-duration"
                        type="text"
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        className="field-input text-sm"
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="collab-commercial" className="block text-xs font-semibold mb-1">
                        Transparansi Biaya & Penggunaan Komersial
                      </label>
                      <textarea
                        id="collab-commercial"
                        rows={2}
                        value={commercialTransparency}
                        onChange={(e) => setCommercialTransparency(e.target.value)}
                        className="field-input text-sm"
                        required
                      />
                    </div>

                    <fieldset className="space-y-1.5">
                      <legend className="text-xs font-semibold">Izin yang Diminta (dicatat terpisah saat Consent)</legend>
                      {(Object.keys(PERMISSION_SCOPE_LABELS) as PermissionScope[]).map((perm) => (
                        <label key={perm} className="flex items-start gap-2 text-xs cursor-pointer py-1">
                          <input
                            type="checkbox"
                            checked={requestedPerms.includes(perm)}
                            onChange={() => togglePerm(perm)}
                            className="mt-0.5 h-4 w-4"
                          />
                          <span>{PERMISSION_SCOPE_LABELS[perm].label}</span>
                        </label>
                      ))}
                    </fieldset>

                    {collabFeedback && (
                      <div
                        role="status"
                        className="rounded border p-3 text-xs font-medium"
                        style={{
                          backgroundColor: collabFeedback.ok ? 'var(--brand-teal-soft)' : 'var(--brand-crimson-soft)',
                          borderColor: collabFeedback.ok ? 'var(--brand-teal)' : 'var(--brand-crimson)',
                        }}
                      >
                        {collabFeedback.message}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <button type="submit" className="btn-primary flex-1 text-sm">
                        Kirim Permintaan
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCollabForm(false)}
                        className="btn-secondary text-sm"
                      >
                        Batal
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>

          <div className="surface-subtle p-4 text-xs space-y-1.5" style={{ color: 'var(--ink-secondary)' }}>
            <p className="font-bold" style={{ color: 'var(--ink-primary)' }}>
              Aturan Akses Karya & Keselamatan
            </p>
            <p>- Tidak diperkenankan meminta nomor telepon/kontak pribadi siswa melalui platform.</p>
            <p>- Karya publik bukan berarti bebas dipakai atau dimodifikasi secara komersial.</p>
            <p>- Akses kode sumber dan dokumen terbatas hanya aktif setelah Consent Record tercatat.</p>
          </div>
        </aside>
      </div>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="project"
        targetId={project.id}
        targetLabel={project.title}
      />
    </div>
  );
};
