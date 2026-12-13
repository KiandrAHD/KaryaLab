import React, { useState } from 'react';
import { useKaryaLab } from '../../store/KaryaLabContext';
import { getCategoryById, READINESS_DISCLAIMER, READINESS_LEVELS } from '../../domain/readiness';
import type { ReadinessLevel } from '../../domain/types';
import { ReadinessMeter, StatusTag } from '../../components/ReadinessMeter';

export const SchoolVerifierWorkspace: React.FC = () => {
  const { state, reviewStudentBySchool } = useKaryaLab();
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<{ ok: boolean; message: string } | null>(null);

  const queue = state.students.filter(
    (s) => s.verificationStatus === 'Awaiting School Validation' || s.verificationStatus === 'Revision Required'
  );
  const completed = state.students.filter(
    (s) => s.verificationStatus !== 'Awaiting School Validation' && s.verificationStatus !== 'Revision Required'
  );

  const handleDecision = (
    studentId: string,
    decision: 'Awaiting Final Approval' | 'Revision Required' | 'School Rejected'
  ) => {
    const defaultReason =
      decision === 'Awaiting Final Approval'
        ? 'Identitas cocok dengan referensi siswa aktif SMK Telkom Purwokerto.'
        : decision === 'Revision Required'
          ? 'Mohon periksa kembali kode pembanding dan kelas yang dimasukkan.'
          : 'Data tidak cocok dengan daftar siswa aktif sekolah.';
    const res = reviewStudentBySchool(studentId, decision, reasons[studentId] || defaultReason);
    setBanner(res);
  };

  return (
    <div className="space-y-6 pb-16 pt-6">
      <section className="surface-card p-6 space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold">Antrean School Verifier (Validasi Identitas Sekolah)</h1>
        <p className="text-sm max-w-3xl" style={{ color: 'var(--ink-secondary)' }}>
          Prinsip akses minimum (least privilege): Verifier hanya melihat nama tampilan, jurusan/kelas, status email, dan kode
          pembanding sekolah. Verifier tidak melihat password maupun dokumen kolaborasi, dan persetujuan di sini meneruskan akun
          ke tahap <strong>Awaiting Final Approval</strong> oleh Platform Admin.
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

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Menunggu Validasi Identitas ({queue.length})</h2>
        {queue.length === 0 ? (
          <div className="surface-card p-8 text-center space-y-2">
            <h3 className="font-bold">Antrean validasi sekolah kosong</h3>
            <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Semua pendaftar siswa saat ini telah diproses. Anda dapat menguji pendaftar baru dari halaman Daftar / Masuk.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {queue.map((stu) => (
              <article key={stu.id} className="surface-card p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap gap-2">
                      <StatusTag
                        label={`Email: ${stu.emailStatus}`}
                        tone={stu.emailStatus === 'Verified' ? 'teal' : 'crimson'}
                      />
                      <StatusTag label={stu.verificationStatus} tone="ochre" />
                    </div>
                    <h3 className="text-lg font-bold">{stu.displayName}</h3>
                    <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                      {stu.major} ({stu.grade}) | Kode Pembanding Sekolah:{' '}
                      <span className="font-mono-code font-semibold" style={{ color: 'var(--ink-primary)' }}>
                        {stu.schoolReferenceCode}
                      </span>
                    </p>
                  </div>
                </div>

                <div>
                  <label htmlFor={`sv-reason-${stu.id}`} className="block text-xs font-semibold mb-1">
                    Catatan Keputusan Validasi (Tercatat di Audit Log)
                  </label>
                  <input
                    id={`sv-reason-${stu.id}`}
                    type="text"
                    value={reasons[stu.id] ?? ''}
                    onChange={(e) => setReasons((prev) => ({ ...prev, [stu.id]: e.target.value }))}
                    placeholder="Kosongkan untuk memakai alasan standar sesuai tombol keputusan..."
                    className="field-input text-sm"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={stu.emailStatus !== 'Verified'}
                    onClick={() => handleDecision(stu.id, 'Awaiting Final Approval')}
                    className="btn-teal text-sm"
                  >
                    Setujui Validasi Sekolah (Kirim ke Admin)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision(stu.id, 'Revision Required')}
                    className="btn-secondary text-sm"
                  >
                    Minta Revisi Data
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision(stu.id, 'School Rejected')}
                    className="btn-secondary text-sm"
                  >
                    Tolak Identitas
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Riwayat Siswa yang Sudah Divalidasi ({completed.length})</h2>
        <div className="overflow-x-auto surface-card">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-subtle)' }}>
                <th className="p-3 font-bold">Siswa</th>
                <th className="p-3 font-bold">Kelas / Kode</th>
                <th className="p-3 font-bold">Status Verifikasi</th>
                <th className="p-3 font-bold">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {completed.map((s) => (
                <tr key={s.id}>
                  <td className="p-3 font-medium">{s.displayName}</td>
                  <td className="p-3 font-mono-code text-xs">
                    {s.major} | {s.schoolReferenceCode}
                  </td>
                  <td className="p-3">
                    <StatusTag label={s.verificationStatus} tone={s.verificationStatus === 'Approved' ? 'teal' : 'neutral'} />
                  </td>
                  <td className="p-3 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                    {s.verificationNote ?? 'Tervalidasi sesuai referensi sekolah.'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export const CuratorWorkspace: React.FC = () => {
  const { state, reviewProjectReadiness, navigate } = useKaryaLab();
  const [selectedLevels, setSelectedLevels] = useState<Record<string, ReadinessLevel>>({});
  const [feedbacks, setFeedbacks] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<{ ok: boolean; message: string } | null>(null);

  const pendingQueue = state.projects.filter(
    (p) => p.readinessStatus === 'Pending Curator Review' || p.readinessStatus === 'Revision Required'
  );
  const verifiedProjects = state.projects.filter((p) => p.readinessStatus === 'Verified');

  const handleReview = (projectId: string, selfLevel: ReadinessLevel, decision: 'Verified' | 'Revision Required') => {
    const level = selectedLevels[projectId] ?? selfLevel;
    const defaultNote =
      decision === 'Verified'
        ? `Ditetapkan Verified RL${level} berdasarkan kelengkapan bukti kategori dan uji yang disertakan.`
        : 'Mohon lengkapi bukti uji pengguna atau dokumentasi pemakaian sebelum verifikasi ulang.';
    const res = reviewProjectReadiness(projectId, decision, level, feedbacks[projectId] || defaultNote);
    setBanner(res);
  };

  return (
    <div className="space-y-6 pb-16 pt-6">
      <section className="surface-card p-6 space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold">Antrean Readiness Curator</h1>
        <p className="text-sm max-w-3xl" style={{ color: 'var(--ink-secondary)' }}>
          Kurator mengevaluasi bukti karya berdasarkan indikator universal dan indikator khusus kategori (misalnya karya desain
          tidak diwajibkan memiliki repository kode). Hasil Verified RL selalu tampil terpisah dari Self-Assessed RL siswa.
        </p>
        <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
          {READINESS_DISCLAIMER}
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

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Menunggu Evaluasi Kurator ({pendingQueue.length})</h2>
        {pendingQueue.length === 0 ? (
          <div className="surface-card p-8 text-center space-y-2">
            <h3 className="font-bold">Tidak ada antrean kurasi Readiness saat ini</h3>
            <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Karya baru yang diajukan siswa akan muncul di sini bersama ringkasan bukti mandiri.
            </p>
          </div>
        ) : (
          pendingQueue.map((project) => {
            const cat = getCategoryById(project.categoryId);
            const chosenLevel = selectedLevels[project.id] ?? project.selfReadinessLevel;
            return (
              <article key={project.id} className="surface-card p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap gap-2">
                      <StatusTag label={cat.name} tone="teal" />
                      <StatusTag label={`Status Publikasi: ${project.status}`} tone="neutral" />
                      <StatusTag label={`Usulan Siswa: Self RL${project.selfReadinessLevel}`} tone="ochre" />
                    </div>
                    <h3 className="text-xl font-bold">{project.title}</h3>
                    <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                      {project.tagline}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('project_detail', { projectId: project.id })}
                    className="btn-secondary text-xs"
                  >
                    Tinjau Detail Lengkap
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="surface-subtle p-3.5 space-y-1">
                    <p className="font-bold text-xs">Bukti yang Diajukan Siswa</p>
                    <p>{project.selfEvidenceSummary}</p>
                    <p className="text-xs pt-1" style={{ color: 'var(--ink-secondary)' }}>
                      <strong>Dokumentasi:</strong> {project.documentationSummary}
                    </p>
                  </div>
                  <div className="surface-subtle p-3.5 space-y-1">
                    <p className="font-bold text-xs">Indikator Khusus Kategori ({cat.name})</p>
                    <p style={{ color: 'var(--ink-secondary)' }}>{cat.curatorFocus}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  <div className="md:col-span-4">
                    <label htmlFor={`cur-lvl-${project.id}`} className="block text-xs font-semibold mb-1">
                      Tetapkan Verified Readiness Level
                    </label>
                    <select
                      id={`cur-lvl-${project.id}`}
                      value={chosenLevel}
                      onChange={(e) =>
                        setSelectedLevels((prev) => ({
                          ...prev,
                          [project.id]: Number(e.target.value) as ReadinessLevel,
                        }))
                      }
                      className="field-input text-sm"
                    >
                      {READINESS_LEVELS.map((r) => (
                        <option key={r.level} value={r.level}>
                          {r.code}: {r.shortTitle}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-8">
                    <label htmlFor={`cur-fb-${project.id}`} className="block text-xs font-semibold mb-1">
                      Alasan Penilaian & Umpan Balik Kurator (Wajib Tercatat)
                    </label>
                    <input
                      id={`cur-fb-${project.id}`}
                      type="text"
                      value={feedbacks[project.id] ?? ''}
                      onChange={(e) => setFeedbacks((prev) => ({ ...prev, [project.id]: e.target.value }))}
                      placeholder="Tuliskan alasan berbasis bukti atau kekurangan yang perlu dilengkapi..."
                      className="field-input text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleReview(project.id, project.selfReadinessLevel, 'Verified')}
                    className="btn-teal text-sm"
                  >
                    Tetapkan Verified RL{chosenLevel}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReview(project.id, project.selfReadinessLevel, 'Revision Required')}
                    className="btn-secondary text-sm"
                  >
                    Minta Bukti Tambahan / Revisi
                  </button>
                </div>
              </article>
            );
          })
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Karya dengan Verified Readiness ({verifiedProjects.length})</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {verifiedProjects.map((p) => (
            <div key={p.id} className="surface-card p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-sm">{p.title}</h3>
                <span className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                  {getCategoryById(p.categoryId).name}
                </span>
              </div>
              <ReadinessMeter selfLevel={p.selfReadinessLevel} verifiedLevel={p.verifiedReadinessLevel} compact />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
