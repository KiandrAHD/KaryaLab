import React, { useState } from 'react';
import { useKaryaLab } from '../../store/KaryaLabContext';
import { canAdminFinalApproveStudent } from '../../domain/guards';
import { getCategoryById } from '../../domain/readiness';
import { StatusTag } from '../../components/ReadinessMeter';

export const AdminWorkspace: React.FC = () => {
  const {
    state,
    adminFinalReviewStudent,
    adminReviewPartner,
    adminModerateProject,
    adminModerateNeed,
    resolveAbuseReport,
    navigate,
  } = useKaryaLab();

  const [tab, setTab] = useState<'students' | 'partners' | 'projects' | 'needs' | 'audit'>('students');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [auditFilter, setAuditFilter] = useState<string>('all');
  const [banner, setBanner] = useState<{ ok: boolean; message: string } | null>(null);

  /** Tampilkan hasil mutasi async tanpa membuat setiap handler async. */
  const flash = (operation: Promise<{ ok: boolean; message: string }>) => {
    void operation.then(setBanner);
  };

  const pendingStudents = state.students.filter((s) => s.verificationStatus !== 'Approved');
  const pendingPartners = state.partners.filter((p) => p.verificationStatus !== 'Verified');
  const pendingProjects = state.projects.filter((p) => p.status !== 'Published');
  const pendingNeeds = state.partnerNeeds.filter((n) => n.status !== 'Published');
  const openReports = state.abuseReports.filter((r) => r.status !== 'Resolved');

  const filteredLogs =
    auditFilter === 'all'
      ? state.auditLogs
      : state.auditLogs.filter((l) => l.objectType === auditFilter);

  return (
    <div className="space-y-6 pb-16 pt-6">
      <section className="surface-card p-6 space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold">Panel Platform Admin, Moderasi, & Audit Trail</h1>
        <p className="text-sm max-w-3xl" style={{ color: 'var(--ink-secondary)' }}>
          Admin melakukan persetujuan akhir siswa setelah validasi sekolah selesai, memverifikasi organisasi mitra,
          memoderasi publikasi karya dan kebutuhan, serta menindaklanjuti laporan penyalahgunaan. Admin tidak dapat melompati
          School Verifier dan tidak mengubah Verified Readiness Level milik kurator.
        </p>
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
          <button type="button" onClick={() => setBanner(null)} className="btn-secondary text-xs">
            Tutup
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Menu Platform Admin">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'students'}
          onClick={() => setTab('students')}
          className={tab === 'students' ? 'btn-primary text-sm' : 'btn-secondary text-sm'}
        >
          Verifikasi Siswa ({pendingStudents.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'partners'}
          onClick={() => setTab('partners')}
          className={tab === 'partners' ? 'btn-primary text-sm' : 'btn-secondary text-sm'}
        >
          Verifikasi Mitra ({pendingPartners.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'projects'}
          onClick={() => setTab('projects')}
          className={tab === 'projects' ? 'btn-primary text-sm' : 'btn-secondary text-sm'}
        >
          Moderasi Karya ({pendingProjects.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'needs'}
          onClick={() => setTab('needs')}
          className={tab === 'needs' ? 'btn-primary text-sm' : 'btn-secondary text-sm'}
        >
          Moderasi Kebutuhan ({pendingNeeds.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'audit'}
          onClick={() => setTab('audit')}
          className={tab === 'audit' ? 'btn-primary text-sm' : 'btn-secondary text-sm'}
        >
          Laporan ({openReports.length}) & Audit Log ({state.auditLogs.length})
        </button>
      </div>

      {/* TAB 1: FINAL APPROVAL SISWA */}
      {tab === 'students' && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Persetujuan Akhir Akun Siswa</h2>
          {pendingStudents.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Semua akun siswa terdaftar sudah berstatus Approved.
            </div>
          ) : (
            pendingStudents.map((stu) => {
              const guard = canAdminFinalApproveStudent(stu);
              return (
                <article key={stu.id} className="surface-card p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap gap-2 mb-1">
                        <StatusTag
                          label={`Email: ${stu.emailStatus}`}
                          tone={stu.emailStatus === 'Verified' ? 'teal' : 'crimson'}
                        />
                        <StatusTag
                          label={stu.verificationStatus}
                          tone={stu.verificationStatus === 'Awaiting Final Approval' ? 'teal' : 'ochre'}
                        />
                      </div>
                      <h3 className="text-lg font-bold">{stu.displayName}</h3>
                      <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                        {stu.major} ({stu.grade}) | Divalidasi sekolah:{' '}
                        {stu.schoolValidatedBy ? `${stu.schoolValidatedBy} (${stu.schoolValidatedAt?.slice(0, 10)})` : 'Belum'}
                      </p>
                    </div>
                  </div>

                  {!guard.allowed && (
                    <p className="text-xs rounded p-2.5 border" style={{ backgroundColor: 'var(--accent-ochre-soft)', borderColor: 'var(--accent-ochre-bar)' }}>
                      <strong>Pemisahan Wewenang:</strong> {guard.reason}
                    </p>
                  )}

                  <div>
                    <label htmlFor={`adm-stu-${stu.id}`} className="block text-xs font-semibold mb-1">
                      Alasan Keputusan (Wajib Audit)
                    </label>
                    <input
                      id={`adm-stu-${stu.id}`}
                      type="text"
                      value={notes[stu.id] ?? ''}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [stu.id]: e.target.value }))}
                      placeholder="Kosongkan untuk memakai alasan standar..."
                      className="field-input text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        flash(
                          adminFinalReviewStudent(
                            stu.id,
                            'Approved',
                            notes[stu.id] || 'Validasi sekolah terpenuhi dan kelengkapan profil sesuai kebijakan.'
                          )
                        )
                      }
                      className="btn-teal text-sm"
                    >
                      Setujui Final (Aktifkan Akun)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        flash(
                          adminFinalReviewStudent(
                            stu.id,
                            'Revision Required',
                            notes[stu.id] || 'Mohon lengkapi profil sebelum persetujuan akhir.'
                          )
                        )
                      }
                      className="btn-secondary text-sm"
                    >
                      Minta Revisi
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        flash(
                          adminFinalReviewStudent(
                            stu.id,
                            'Rejected',
                            notes[stu.id] || 'Tidak memenuhi syarat verifikasi platform.'
                          )
                        )
                      }
                      className="btn-secondary text-sm"
                    >
                      Tolak
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {/* TAB 2: VERIFIKASI MITRA */}
      {tab === 'partners' && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Antrean Verifikasi Organisasi Mitra</h2>
          {pendingPartners.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Semua organisasi mitra yang terdaftar sudah berstatus Verified.
            </div>
          ) : (
            pendingPartners.map((partner) => (
              <article key={partner.id} className="surface-card p-5 space-y-3">
                <div className="flex flex-wrap gap-2">
                  <StatusTag label={partner.verificationStatus} tone="ochre" />
                  <StatusTag label={partner.sector} tone="neutral" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">{partner.name}</h3>
                  <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                    {partner.location} | Perwakilan: {partner.representativeName} ({partner.representativeRole})
                  </p>
                  <p className="text-sm mt-1">{partner.description}</p>
                  <p className="text-xs mt-1" style={{ color: 'var(--ink-secondary)' }}>
                    <strong>Bukti proporsional UMKM:</strong> {partner.evidenceSummary}
                  </p>
                </div>
                <input
                  type="text"
                  aria-label={`Catatan verifikasi untuk ${partner.name}`}
                  value={notes[partner.id] ?? ''}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [partner.id]: e.target.value }))}
                  placeholder="Catatan verifikasi organisasi..."
                  className="field-input text-sm"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      flash(
                        adminReviewPartner(
                          partner.id,
                          'Verified',
                          notes[partner.id] || 'Profil organisasi, lokasi operasional, dan perwakilan terverifikasi dasar.'
                        )
                      )
                    }
                    className="btn-teal text-sm"
                  >
                    Tetapkan Verified Partner
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      flash(
                        adminReviewPartner(
                          partner.id,
                          'Revision Required',
                          notes[partner.id] || 'Mohon lengkapi bukti perwakilan organisasi.'
                        )
                      )
                    }
                    className="btn-secondary text-sm"
                  >
                    Minta Revisi Profil
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      flash(
                        adminReviewPartner(
                          partner.id,
                          'Rejected',
                          notes[partner.id] || 'Organisasi belum memenuhi syarat verifikasi dasar.'
                        )
                      )
                    }
                    className="btn-secondary text-sm"
                  >
                    Tolak
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      )}

      {/* TAB 3: MODERASI KARYA */}
      {tab === 'projects' && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Moderasi Publikasi Karya Siswa</h2>
          {pendingProjects.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Tidak ada karya yang menunggu moderasi.
            </div>
          ) : (
            pendingProjects.map((project) => (
              <article key={project.id} className="surface-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <StatusTag label={`Status: ${project.status}`} tone="ochre" />
                    <StatusTag label={getCategoryById(project.categoryId).name} tone="neutral" />
                    <StatusTag label={`Self RL${project.selfReadinessLevel}`} tone="neutral" />
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('project_detail', { projectId: project.id })}
                    className="btn-secondary text-xs"
                  >
                    Pratinjau Karya
                  </button>
                </div>
                <div>
                  <h3 className="text-lg font-bold">{project.title}</h3>
                  <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                    Pemilik: {project.ownerDisplayName} ({project.major}) | {project.tagline}
                  </p>
                  <p className="text-xs mt-1" style={{ color: 'var(--ink-secondary)' }}>
                    <strong>Deklarasi IP & Aset Pihak Ketiga:</strong> {project.ipDeclaration.thirdPartyAssets}
                  </p>
                </div>
                <input
                  type="text"
                  aria-label={`Catatan moderasi karya ${project.title}`}
                  value={notes[project.id] ?? ''}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [project.id]: e.target.value }))}
                  placeholder="Catatan moderasi konten, keselamatan, dan kepatuhan IP..."
                  className="field-input text-sm"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      flash(
                        adminModerateProject(
                          project.id,
                          'Published',
                          notes[project.id] || 'Kelengkapan konten, keamanan, dan deklarasi hak karya memenuhi syarat publikasi.'
                        )
                      )
                    }
                    className="btn-teal text-sm"
                  >
                    Setujui & Publikasikan ke Katalog
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      flash(
                        adminModerateProject(
                          project.id,
                          'Revision Required',
                          notes[project.id] || 'Mohon perjelas sumber aset pihak ketiga sebelum dipublikasikan.'
                        )
                      )
                    }
                    className="btn-secondary text-sm"
                  >
                    Minta Revisi
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      flash(
                        adminModerateProject(
                          project.id,
                          'Rejected',
                          notes[project.id] || 'Konten tidak memenuhi pedoman keselamatan platform.'
                        )
                      )
                    }
                    className="btn-secondary text-sm"
                  >
                    Tolak
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      )}

      {/* TAB 4: MODERASI KEBUTUHAN MITRA */}
      {tab === 'needs' && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Moderasi Kebutuhan Mitra</h2>
          {pendingNeeds.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Semua kebutuhan mitra yang diajukan sudah dimoderasi.
            </div>
          ) : (
            pendingNeeds.map((need) => (
              <article key={need.id} className="surface-card p-5 space-y-3">
                <div className="flex flex-wrap gap-2">
                  <StatusTag label={`Status: ${need.status}`} tone="ochre" />
                  <StatusTag label={getCategoryById(need.categoryId).name} tone="neutral" />
                  <StatusTag label={`Prioritas ${need.priority}`} tone="neutral" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">{need.title}</h3>
                  <p className="text-sm font-medium" style={{ color: 'var(--ink-secondary)' }}>
                    {need.partnerName} | {need.partnerLocation}
                  </p>
                  <p className="text-sm mt-1">{need.problemStatement}</p>
                </div>
                <input
                  type="text"
                  aria-label={`Catatan moderasi kebutuhan ${need.title}`}
                  value={notes[need.id] ?? ''}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [need.id]: e.target.value }))}
                  placeholder="Catatan moderasi (cek kejelasan ruang lingkup dan bebas permintaan kontak pribadi)..."
                  className="field-input text-sm"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      flash(
                        adminModerateNeed(
                          need.id,
                          'Published',
                          notes[need.id] || 'Kebutuhan relevan, jelas, dan aman untuk kolaborasi siswa.'
                        )
                      )
                    }
                    className="btn-teal text-sm"
                  >
                    Setujui & Publikasikan ke Matchmaker
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      flash(
                        adminModerateNeed(
                          need.id,
                          'Revision Required',
                          notes[need.id] || 'Mohon perjelas ruang lingkup dan hasil yang diharapkan.'
                        )
                      )
                    }
                    className="btn-secondary text-sm"
                  >
                    Minta Revisi
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      flash(
                        adminModerateNeed(
                          need.id,
                          'Rejected',
                          notes[need.id] || 'Kebutuhan mengandung permintaan di luar kebijakan keselamatan siswa.'
                        )
                      )
                    }
                    className="btn-secondary text-sm"
                  >
                    Tolak
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      )}

      {/* TAB 5: LAPORAN PENYALAHGUNAAN & AUDIT LOG APPEND-ONLY */}
      {tab === 'audit' && (
        <section className="space-y-8">
          <div className="space-y-3">
            <h2 className="text-xl font-bold">Laporan Keselamatan & Penyalahgunaan ({state.abuseReports.length})</h2>
            {state.abuseReports.map((rep) => (
              <article key={rep.id} className="surface-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <StatusTag label={rep.category} tone={rep.status === 'Resolved' ? 'teal' : 'crimson'} />
                    <StatusTag label={`Status: ${rep.status}`} tone="neutral" />
                  </div>
                  <span className="font-mono-code text-xs" style={{ color: 'var(--ink-secondary)' }}>
                    {rep.id} | {rep.reportedAt.slice(0, 10)}
                  </span>
                </div>
                <p className="text-sm font-bold">Objek: {rep.targetLabel}</p>
                <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                  {rep.details}
                </p>
                {rep.status !== 'Resolved' ? (
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      aria-label={`Tindakan penyelesaian untuk ${rep.id}`}
                      value={notes[rep.id] ?? ''}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))}
                      placeholder="Catat hasil pemeriksaan dan tindakan pemulihan..."
                      className="field-input text-sm flex-1 min-w-[220px]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        flash(
                          resolveAbuseReport(
                            rep.id,
                            notes[rep.id] || 'Laporan ditinjau, pihak terkait diklarifikasi, dan bukti tetap diarsipkan.'
                          )
                        )
                      }
                      className="btn-teal text-sm"
                    >
                      Tandai Selesai
                    </button>
                  </div>
                ) : (
                  <p className="text-xs rounded p-2.5 border" style={{ backgroundColor: 'var(--brand-teal-soft)', borderColor: 'var(--brand-teal)' }}>
                    <strong>Resolusi tercatat:</strong> {rep.resolutionNote}
                  </p>
                )}
              </article>
            ))}
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">Audit Log (Append-Only, Tidak Dapat Diedit)</h2>
                <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                  Setiap tindakan verifikasi, moderasi, kurasi Readiness, dan pencatatan Consent terekam otomatis.
                </p>
              </div>
              <select
                aria-label="Filter objek audit log"
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                className="field-input text-sm !w-auto"
              >
                <option value="all">Semua Objek</option>
                <option value="student">Verifikasi Siswa</option>
                <option value="partner">Verifikasi Mitra</option>
                <option value="project">Moderasi Karya</option>
                <option value="need">Kebutuhan Mitra</option>
                <option value="readiness">Kurasi Readiness</option>
                <option value="collaboration">Kolaborasi & Consent</option>
                <option value="report">Laporan Keselamatan</option>
              </select>
            </div>

            <div className="overflow-x-auto surface-card">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-subtle)' }}>
                    <th className="p-3 font-bold">Waktu</th>
                    <th className="p-3 font-bold">Aktor</th>
                    <th className="p-3 font-bold">Objek & Aksi</th>
                    <th className="p-3 font-bold">Hasil</th>
                    <th className="p-3 font-bold">Alasan</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  {filteredLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="p-3 font-mono-code whitespace-nowrap text-xs">
                        {log.occurredAt.slice(0, 16).replace('T', ' ')}
                      </td>
                      <td className="p-3">
                        <div className="font-semibold">{log.actorName}</div>
                        <div className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                          {log.actorRole}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="font-semibold">{log.objectLabel}</div>
                        <div className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                          {log.action}
                        </div>
                      </td>
                      <td className="p-3">
                        <StatusTag
                          label={log.outcome}
                          tone={
                            log.outcome === 'Approved' || log.outcome === 'Recorded'
                              ? 'teal'
                              : log.outcome === 'Blocked' || log.outcome === 'Rejected'
                                ? 'crimson'
                                : 'ochre'
                          }
                        />
                      </td>
                      <td className="p-3 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                        {log.reason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
