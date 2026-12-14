import React, { useState } from 'react';
import { useKaryaLab } from '../../store/KaryaLabContext';
import { useAuth } from '../../auth/AuthContext';
import { CATEGORIES, getCategoryById, PERMISSION_SCOPE_LABELS, READINESS_LEVELS } from '../../domain/readiness';
import { canStudentSubmitProject } from '../../domain/guards';
import type { CategoryId, PermissionScope, ReadinessLevel, TeamType } from '../../domain/types';
import { ReadinessMeter, StatusTag } from '../../components/ReadinessMeter';

export const StudentWorkspace: React.FC = () => {
  const {
    state,
    activeStudentId,
    updateStudentPrivacy,
    createTeam,
    respondTeamInvitation,
    createProject,
    respondCollaboration,
    grantCollaborationConsent,
    revokeCollaborationConsent,
    updateCollaborationProgress,
    markNotificationsRead,
    navigate,
  } = useKaryaLab();
  const { resendVerification } = useAuth();

  const student = state.students.find((s) => s.id === activeStudentId) ?? state.students[0];

  const [tab, setTab] = useState<'projects' | 'teams' | 'collaborations' | 'privacy'>('projects');
  const [banner, setBanner] = useState<{ ok: boolean; message: string } | null>(null);

  /** Tampilkan hasil mutasi async tanpa membuat setiap handler async. */
  const flash = (operation: Promise<{ ok: boolean; message: string }>) => {
    void operation.then(setBanner);
  };


  // Form Karya Baru
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [ownershipType, setOwnershipType] = useState<'individual' | 'team'>('individual');
  const [ownerTeamId, setOwnerTeamId] = useState('');
  const [categoryId, setCategoryId] = useState<CategoryId>('software');
  const [tagsText, setTagsText] = useState('umkm, pencatatan, purwokerto');
  const [problemStatement, setProblemStatement] = useState('');
  const [solutionSummary, setSolutionSummary] = useState('');
  const [targetUsers, setTargetUsers] = useState('');
  const [uniqueValue, setUniqueValue] = useState('');
  const [techText, setTechText] = useState('Laravel, MySQL, Tailwind CSS');
  const [docSummary, setDocSummary] = useState('');
  const [thirdPartyAssets, setThirdPartyAssets] = useState('Library open-source MIT');
  const [selfRL, setSelfRL] = useState<ReadinessLevel>(3);
  const [selfEvidence, setSelfEvidence] = useState('');

  // Form Tim Baru
  const [teamName, setTeamName] = useState('');
  const [teamType, setTeamType] = useState<TeamType>('flexible_project');
  const [teamDesc, setTeamDesc] = useState('');
  const [inviteStudentId, setInviteStudentId] = useState('');

  // Form Consent Kolaborasi
  const [consentCollabId, setConsentCollabId] = useState<string | null>(null);
  const [consentPerms, setConsentPerms] = useState<PermissionScope[]>(['demo_access', 'testing']);
  const [consentScope, setConsentScope] = useState(
    'Izin pengujian terbatas selama masa evaluasi tanpa akses source code dan tanpa hak komersial.'
  );
  const [consentExpiry, setConsentExpiry] = useState('2027-03-31');

  // Workspace belum memuat profil siswa sesi ini (mis. tepat setelah registrasi):
  // tampilkan status muat, bukan merender dashboard dengan data kosong.
  if (!student) {
    return (
      <section className="surface-card p-5 sm:p-6 space-y-3">
        <h1 className="text-2xl sm:text-3xl font-bold">Dashboard Siswa</h1>
        <p className="text-sm" role="status" style={{ color: 'var(--ink-secondary)' }}>
          Memuat profil siswa dari server...
        </p>
      </section>
    );
  }

  const submitGuard = canStudentSubmitProject(student);
  const myProjects = state.projects.filter(
    (p) => p.ownerStudentId === student.id || p.contributors.some((c) => c.studentId === student.id)
  );
  const myTeams = state.teams.filter((t) => t.members.some((m) => m.studentId === student.id));
  const myInvitations = state.teamInvitations.filter(
    (i) => i.invitedStudentId === student.id && i.status === 'Pending'
  );
  const myCollabs = state.collaborations.filter((c) => c.ownerStudentId === student.id);
  const myNotifs = state.notifications.filter((n) => n.targetRole === 'student');

  const handleCreateProject = async (submitForModeration: boolean) => {
    const res = await createProject({
      title,
      tagline,
      ownershipType,
      ownerTeamId: ownershipType === 'team' ? ownerTeamId || myTeams[0]?.id : undefined,
      categoryId,
      tags: tagsText.split(',').map((t) => t.trim()),
      problemStatement,
      solutionSummary,
      targetUsers,
      uniqueValue,
      technologies: techText.split(',').map((t) => t.trim()),
      documentationSummary: docSummary,
      thirdPartyAssets,
      selfReadinessLevel: selfRL,
      selfEvidenceSummary: selfEvidence,
      submitForModeration,
    });
    setBanner(res);
    if (res.ok) {
      setTitle('');
      setTagline('');
      setProblemStatement('');
      setSolutionSummary('');
      setTargetUsers('');
      setUniqueValue('');
      setDocSummary('');
      setSelfEvidence('');
      setShowProjectForm(false);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await createTeam({
      name: teamName,
      teamType,
      description: teamDesc,
      inviteStudentId: inviteStudentId || undefined,
    });
    setBanner(res);
    if (res.ok) {
      setTeamName('');
      setTeamDesc('');
      setInviteStudentId('');
    }
  };

  const toggleConsentPerm = (perm: PermissionScope) => {
    setConsentPerms((prev) => (prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]));
  };

  const handleRecordConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentCollabId) return;
    const res = await grantCollaborationConsent({
      collaborationId: consentCollabId,
      grantedPermissions: consentPerms,
      scopeSummary: consentScope,
      expiresAt: consentExpiry,
    });
    setBanner(res);
    if (res.ok) {
      setConsentCollabId(null);
    }
  };

  return (
    <div className="space-y-6 pb-16 pt-6">
      {/* Header Ringkas: identitas datang dari sesi Laravel */}
      <section className="surface-card p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold">Dashboard Siswa</h1>
          <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
            Kelola karya individu atau tim, bukti Readiness Level, tanggapan kolaborasi, dan catatan izin hak pakai.
          </p>
        </div>

        {/* Status Terpisah: Email vs Verifikasi Sekolah vs Akun */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <StatusTag
            label={`Email: ${student.emailStatus}`}
            tone={student.emailStatus === 'Verified' ? 'teal' : 'ochre'}
          />
          <StatusTag
            label={`Verifikasi Identitas: ${student.verificationStatus}`}
            tone={
              student.verificationStatus === 'Approved'
                ? 'teal'
                : student.verificationStatus === 'School Rejected' || student.verificationStatus === 'Rejected'
                  ? 'crimson'
                  : 'ochre'
            }
          />
          <StatusTag
            label={`Akun: ${student.accountStatus}`}
            tone={student.accountStatus === 'Active' ? 'teal' : 'neutral'}
          />
          <span className="text-xs ml-auto" style={{ color: 'var(--ink-secondary)' }}>
            {student.major} | {student.grade}
          </span>
        </div>

        {student.emailStatus === 'Unverified' && (
          <div className="surface-subtle p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm">
              Email belum terverifikasi. Verifikasi email diperlukan sebelum data masuk antrean School Verifier.
            </p>
            <button
              type="button"
              onClick={() =>
                void resendVerification()
                  .then(() => setBanner({ ok: true, message: 'Tautan verifikasi email telah dikirim ulang ke email akun Anda.' }))
                  .catch((error: unknown) =>
                    setBanner({ ok: false, message: error instanceof Error ? error.message : 'Gagal mengirim ulang verifikasi.' })
                  )
              }
              className="btn-teal text-sm"
            >
              Kirim Ulang Verifikasi Email
            </button>
          </div>
        )}

        {!submitGuard.allowed && (
          <div
            role="status"
            className="rounded border p-3.5 text-sm"
            style={{ backgroundColor: 'var(--accent-ochre-soft)', borderColor: 'var(--accent-ochre-bar)' }}
          >
            <strong>Akses Publikasi Dibatasi:</strong> {submitGuard.reason} Anda masih dapat menyimpan Draft lokal, namun
            pengiriman ke moderasi publik terbuka setelah seluruh tahap verifikasi selesai.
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

      {/* Navigasi Sub-Tab Berbasis Keputusan */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Menu ruang kerja siswa">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'projects'}
          onClick={() => setTab('projects')}
          className={tab === 'projects' ? 'btn-primary text-sm' : 'btn-secondary text-sm'}
        >
          Karya Saya ({myProjects.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'collaborations'}
          onClick={() => setTab('collaborations')}
          className={tab === 'collaborations' ? 'btn-primary text-sm' : 'btn-secondary text-sm'}
        >
          Kolaborasi & Consent ({myCollabs.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'teams'}
          onClick={() => setTab('teams')}
          className={tab === 'teams' ? 'btn-primary text-sm' : 'btn-secondary text-sm'}
        >
          Tim & Undangan ({myTeams.length}{myInvitations.length > 0 ? ` | ${myInvitations.length} baru` : ''})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'privacy'}
          onClick={() => {
            setTab('privacy');
            markNotificationsRead('student');
          }}
          className={tab === 'privacy' ? 'btn-primary text-sm' : 'btn-secondary text-sm'}
        >
          Privasi & Notifikasi ({myNotifs.filter((n) => !n.read).length})
        </button>
      </div>

      {/* TAB 1: KARYA SAYA */}
      {tab === 'projects' && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Daftar Karya & Pengajuan Baru</h2>
            <button
              type="button"
              onClick={() => setShowProjectForm((prev) => !prev)}
              className="btn-teal text-sm"
            >
              {showProjectForm ? 'Tutup Formulir Karya' : 'Buat Karya Baru'}
            </button>
          </div>

          {showProjectForm && (
            <div className="surface-card p-6 space-y-4">
              <h3 className="text-lg font-bold">Formulir Karya Individu atau Tim</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prj-title" className="block text-xs font-semibold mb-1">
                    Judul Karya
                  </label>
                  <input
                    id="prj-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: NotaLaundry D.I. Panjaitan"
                    className="field-input text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="prj-cat" className="block text-xs font-semibold mb-1">
                    Kategori Lintas Disiplin
                  </label>
                  <select
                    id="prj-cat"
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
                  <label htmlFor="prj-own" className="block text-xs font-semibold mb-1">
                    Kepemilikan Karya
                  </label>
                  <select
                    id="prj-own"
                    value={ownershipType}
                    onChange={(e) => setOwnershipType(e.target.value as 'individual' | 'team')}
                    className="field-input text-sm"
                  >
                    <option value="individual">Karya Individu</option>
                    <option value="team" disabled={myTeams.length === 0}>
                      Karya Tim {myTeams.length === 0 ? '(Buat tim dulu)' : ''}
                    </option>
                  </select>
                </div>
                {ownershipType === 'team' && myTeams.length > 0 && (
                  <div>
                    <label htmlFor="prj-team" className="block text-xs font-semibold mb-1">
                      Pilih Tim Pemilik
                    </label>
                    <select
                      id="prj-team"
                      value={ownerTeamId || myTeams[0].id}
                      onChange={(e) => setOwnerTeamId(e.target.value)}
                      className="field-input text-sm"
                    >
                      {myTeams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.teamType === 'permanent' ? 'Permanent' : 'Flexible'})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="prj-tagline" className="block text-xs font-semibold mb-1">
                  Ringkasan Singkat (1 Kalimat)
                </label>
                <input
                  id="prj-tagline"
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Apa fungsi utama karya ini bagi penggunanya?"
                  className="field-input text-sm"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prj-prob" className="block text-xs font-semibold mb-1">
                    Masalah yang Diselesaikan
                  </label>
                  <textarea
                    id="prj-prob"
                    rows={3}
                    value={problemStatement}
                    onChange={(e) => setProblemStatement(e.target.value)}
                    placeholder="Jelaskan masalah nyata yang dialami pengguna..."
                    className="field-input text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="prj-sol" className="block text-xs font-semibold mb-1">
                    Solusi & Fitur Utama
                  </label>
                  <textarea
                    id="prj-sol"
                    rows={3}
                    value={solutionSummary}
                    onChange={(e) => setSolutionSummary(e.target.value)}
                    placeholder="Jelaskan cara kerja dan kemampuan utama karya..."
                    className="field-input text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="prj-users" className="block text-xs font-semibold mb-1">
                    Pengguna Sasaran
                  </label>
                  <input
                    id="prj-users"
                    type="text"
                    value={targetUsers}
                    onChange={(e) => setTargetUsers(e.target.value)}
                    placeholder="Contoh: Pemilik laundry kos"
                    className="field-input text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="prj-tech" className="block text-xs font-semibold mb-1">
                    Teknologi / Metode (pisahkan koma)
                  </label>
                  <input
                    id="prj-tech"
                    type="text"
                    value={techText}
                    onChange={(e) => setTechText(e.target.value)}
                    className="field-input text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="prj-tags" className="block text-xs font-semibold mb-1">
                    Tag Pencarian (pisahkan koma)
                  </label>
                  <input
                    id="prj-tags"
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    className="field-input text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="prj-uniq" className="block text-xs font-semibold mb-1">
                  Nilai Unik / Pembeda
                </label>
                <textarea
                  id="prj-uniq"
                  rows={2}
                  value={uniqueValue}
                  onChange={(e) => setUniqueValue(e.target.value)}
                  placeholder="Apa yang membedakan karya ini dari solusi sejenis?"
                  className="field-input text-sm"
                />
              </div>

              <div>
                <label htmlFor="prj-doc" className="block text-xs font-semibold mb-1">
                  Ringkasan Dokumentasi Karya
                </label>
                <textarea
                  id="prj-doc"
                  rows={2}
                  value={docSummary}
                  onChange={(e) => setDocSummary(e.target.value)}
                  placeholder="Dokumentasi teknis, panduan penggunaan, dan catatan pengujian."
                  className="field-input text-sm"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <div>
                  <label htmlFor="prj-rl" className="block text-xs font-semibold mb-1">
                    Self-Assessment Readiness Level (Terpisah dari Verified RL Kurator)
                  </label>
                  <select
                    id="prj-rl"
                    value={selfRL}
                    onChange={(e) => setSelfRL(Number(e.target.value) as ReadinessLevel)}
                    className="field-input text-sm"
                  >
                    {READINESS_LEVELS.map((r) => (
                      <option key={r.level} value={r.level}>
                        {r.code}: {r.shortTitle}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="prj-ip" className="block text-xs font-semibold mb-1">
                    Pernyataan Aset Pihak Ketiga & Lisensi
                  </label>
                  <input
                    id="prj-ip"
                    type="text"
                    value={thirdPartyAssets}
                    onChange={(e) => setThirdPartyAssets(e.target.value)}
                    className="field-input text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="prj-ev" className="block text-xs font-semibold mb-1">
                  Ringkasan Bukti Readiness untuk Ditinjau Kurator
                </label>
                <textarea
                  id="prj-ev"
                  rows={2}
                  value={selfEvidence}
                  onChange={(e) => setSelfEvidence(e.target.value)}
                  placeholder="Contoh: Hasil pengujian internal 5 skenario dan panduan penggunaan..."
                  className="field-input text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button type="button" onClick={() => handleCreateProject(false)} className="btn-secondary text-sm">
                  Simpan sebagai Draft
                </button>
                <button
                  type="button"
                  onClick={() => handleCreateProject(true)}
                  disabled={!submitGuard.allowed}
                  className="btn-primary text-sm"
                >
                  Kirim ke Moderasi Admin & Kurator RL
                </button>
              </div>
            </div>
          )}

          {myProjects.length === 0 ? (
            <div className="surface-card p-8 text-center space-y-2">
              <h3 className="text-base font-bold">Belum ada karya yang terdaftar pada akun ini</h3>
              <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                Klik tombol Buat Karya Baru untuk mulai menyusun draft atau mengajukan karya ke moderasi.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {myProjects.map((project) => (
                <article key={project.id} className="surface-card p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap gap-1.5">
                        <StatusTag
                          label={`Publikasi: ${project.status}`}
                          tone={project.status === 'Published' ? 'teal' : project.status === 'Rejected' ? 'crimson' : 'ochre'}
                        />
                        <StatusTag label={`Readiness: ${project.readinessStatus}`} tone="neutral" />
                        <StatusTag label={getCategoryById(project.categoryId).name} tone="neutral" />
                      </div>
                      <h3 className="text-lg font-bold">{project.title}</h3>
                      <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                        {project.tagline}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('project_detail', { projectId: project.id })}
                      className="btn-secondary text-sm"
                    >
                      Buka Detail
                    </button>
                  </div>
                  <ReadinessMeter
                    selfLevel={project.selfReadinessLevel}
                    verifiedLevel={project.verifiedReadinessLevel}
                    compact
                  />
                  {project.moderationNote && (
                    <p className="text-xs rounded p-2.5 border" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
                      <strong>Catatan Moderasi Admin:</strong> {project.moderationNote}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: KOLABORASI & CONSENT HAK KARYA */}
      {tab === 'collaborations' && (
        <section className="space-y-5">
          <div>
            <h2 className="text-xl font-bold">Permintaan Kolaborasi & Pencatatan Consent Hak Karya</h2>
            <p className="text-sm mt-1" style={{ color: 'var(--ink-secondary)' }}>
              Persetujuan menerima diskusi (Accepted) selalu terpisah dari pemberian hak pakai karya (Authorized). Penolakan tidak
              pernah menurunkan Readiness Level karya.
            </p>
          </div>

          {myCollabs.length === 0 ? (
            <div className="surface-card p-8 text-center space-y-2">
              <h3 className="text-base font-bold">Belum ada permintaan kolaborasi masuk</h3>
              <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                Mitra terverifikasi dapat mengirim permintaan melalui Katalog Karya atau Matchmaker.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {myCollabs.map((collab) => (
                <article key={collab.id} className="surface-card p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap gap-2">
                        <StatusTag label={collab.type} tone="neutral" />
                        <StatusTag
                          label={`Status: ${collab.status}`}
                          tone={
                            collab.status === 'Authorized' || collab.status === 'In Progress' || collab.status === 'Completed'
                              ? 'teal'
                              : collab.status === 'Declined' || collab.status === 'Disputed'
                                ? 'crimson'
                                : 'ochre'
                          }
                        />
                      </div>
                      <h3 className="text-lg font-bold">{collab.projectTitle}</h3>
                      <p className="text-sm font-medium" style={{ color: 'var(--ink-secondary)' }}>
                        Dari Mitra: {collab.partnerName} | Durasi: {collab.duration}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="surface-subtle p-3.5 space-y-1">
                      <p className="font-bold text-xs">Ruang Lingkup & Transparansi</p>
                      <p>{collab.scopeDescription}</p>
                      <p className="text-xs pt-1" style={{ color: 'var(--ink-secondary)' }}>
                        <strong>Biaya/Komersial:</strong> {collab.commercialTransparency}
                      </p>
                    </div>
                    <div className="surface-subtle p-3.5 space-y-1">
                      <p className="font-bold text-xs">Izin yang Diminta Mitra</p>
                      <ul className="text-xs space-y-1">
                        {collab.requestedPermissions.map((perm) => (
                          <li key={perm}>- {PERMISSION_SCOPE_LABELS[perm].label}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Aksi Tahap 1: Tanggapan Diskusi Awal */}
                  {(collab.status === 'Pending Response' || collab.status === 'Clarification') && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                      <button
                        type="button"
                        onClick={() =>
                          flash(
                            respondCollaboration(
                              collab.id,
                              'Accepted',
                              'Menerima diskusi awal ruang lingkup (belum memberikan izin hak pakai).'
                            )
                          )
                        }
                        className="btn-teal text-sm"
                      >
                        Terima Diskusi (Masuk Pending Consent)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          flash(
                            respondCollaboration(
                              collab.id,
                              'Clarification',
                              'Mohon perjelas jadwal pendampingan dan batasan data uji.'
                            )
                          )
                        }
                        className="btn-secondary text-sm"
                      >
                        Minta Klarifikasi
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          flash(
                            respondCollaboration(
                              collab.id,
                              'Declined',
                              'Menolak permintaan karena fokus jadwal sekolah saat ini.'
                            )
                          )
                        }
                        className="btn-secondary text-sm"
                      >
                        Tolak Permintaan
                      </button>
                    </div>
                  )}

                  {/* Aksi Tahap 2: Pencatatan Consent Record Terpisah */}
                  {(collab.status === 'Pending Consent' || collab.status === 'Accepted' || collab.status === 'On Hold') && (
                    <div className="pt-2 border-t space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-medium" style={{ color: 'var(--accent-ochre)' }}>
                          Status belum Authorized. Rekam Consent Record eksplisit untuk mengesahkan izin spesifik.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setConsentCollabId(consentCollabId === collab.id ? null : collab.id);
                            setConsentPerms(collab.requestedPermissions);
                          }}
                          className="btn-primary text-sm"
                        >
                          {consentCollabId === collab.id ? 'Tutup Form Consent' : 'Catat Consent Record (Sahkan Izin)'}
                        </button>
                      </div>

                      {consentCollabId === collab.id && (
                        <form onSubmit={handleRecordConsent} className="surface-subtle p-4 space-y-3">
                          <h4 className="text-sm font-bold">Pencatatan Consent Record (Pemisahan Hak Karya)</h4>
                          <fieldset className="space-y-1.5">
                            <legend className="text-xs font-semibold">Pilih Izin Spesifik yang Disetujui:</legend>
                            {(Object.keys(PERMISSION_SCOPE_LABELS) as PermissionScope[]).map((perm) => (
                              <label key={perm} className="flex items-start gap-2 text-xs cursor-pointer py-1">
                                <input
                                  type="checkbox"
                                  checked={consentPerms.includes(perm)}
                                  onChange={() => toggleConsentPerm(perm)}
                                  className="mt-0.5 h-4 w-4"
                                />
                                <span>
                                  <strong>{PERMISSION_SCOPE_LABELS[perm].label}:</strong>{' '}
                                  {PERMISSION_SCOPE_LABELS[perm].description}
                                </span>
                              </label>
                            ))}
                          </fieldset>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label htmlFor={`cns-scope-${collab.id}`} className="block text-xs font-semibold mb-1">
                                Ringkasan Ruang Lingkup Izin
                              </label>
                              <input
                                id={`cns-scope-${collab.id}`}
                                type="text"
                                value={consentScope}
                                onChange={(e) => setConsentScope(e.target.value)}
                                className="field-input text-sm"
                                required
                              />
                            </div>
                            <div>
                              <label htmlFor={`cns-exp-${collab.id}`} className="block text-xs font-semibold mb-1">
                                Tanggal Kedaluwarsa Izin
                              </label>
                              <input
                                id={`cns-exp-${collab.id}`}
                                type="date"
                                value={consentExpiry}
                                onChange={(e) => setConsentExpiry(e.target.value)}
                                className="field-input text-sm"
                                required
                              />
                            </div>
                          </div>
                          <button type="submit" className="btn-teal text-sm">
                            Sahkan Consent Record & Ubah Status ke Authorized
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  {/* Daftar Consent Record Tercatat */}
                  {collab.consents.length > 0 && (
                    <div className="pt-2 border-t space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
                      <p className="text-xs font-bold">Consent Record Tercatat ({collab.consents.length})</p>
                      {collab.consents.map((cn) => (
                        <div
                          key={cn.id}
                          className="rounded border p-3 text-xs space-y-1"
                          style={{
                            backgroundColor: cn.revoked ? 'var(--brand-crimson-soft)' : 'var(--brand-teal-soft)',
                            borderColor: cn.revoked ? 'var(--brand-crimson)' : 'var(--brand-teal)',
                          }}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono-code font-bold">
                              {cn.termsVersion} | Berlaku s.d. {cn.expiresAt} {cn.revoked ? '(DICABUT)' : '(AKTIF)'}
                            </span>
                            {!cn.revoked && (
                              <button
                                type="button"
                                onClick={() =>
                                  flash(
                                    revokeCollaborationConsent(
                                      collab.id,
                                      cn.id,
                                      'Pencabutan izin oleh pemilik karya untuk peninjauan ulang ruang lingkup.'
                                    )
                                  )
                                }
                                className="btn-secondary !min-h-[36px] text-xs"
                              >
                                Cabut Izin
                              </button>
                            )}
                          </div>
                          <p>
                            <strong>Pemberi Izin:</strong> {cn.grantorName} ({cn.grantorAuthority})
                          </p>
                          <p>
                            <strong>Izin diberikan:</strong>{' '}
                            {cn.grantedPermissions.map((p) => PERMISSION_SCOPE_LABELS[p].label).join(', ')}
                          </p>
                          <p>{cn.scopeSummary}</p>
                        </div>
                      ))}

                      {collab.status === 'Authorized' && (
                        <button
                          type="button"
                          onClick={() =>
                            flash(
                              updateCollaborationProgress(
                                collab.id,
                                'In Progress',
                                'Pelaksanaan kolaborasi dimulai setelah Consent Record aktif.'
                              )
                            )
                          }
                          className="btn-primary text-sm mt-2"
                        >
                          Mulai Pelaksanaan (In Progress)
                        </button>
                      )}
                      {collab.status === 'In Progress' && (
                        <button
                          type="button"
                          onClick={() =>
                            flash(
                              updateCollaborationProgress(
                                collab.id,
                                'Completed',
                                'Tahap kolaborasi selesai dengan evaluasi bersama mitra.'
                              )
                            )
                          }
                          className="btn-teal text-sm mt-2"
                        >
                          Tandai Selesai (Completed)
                        </button>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: TIM & UNDANGAN */}
      {tab === 'teams' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-5">
            {myInvitations.length > 0 && (
              <div className="surface-card p-5 space-y-3" style={{ borderColor: 'var(--accent-ochre-bar)' }}>
                <h2 className="text-base font-bold">Undangan Tim Menunggu Persetujuan Eksplisit</h2>
                {myInvitations.map((inv) => (
                  <div key={inv.id} className="surface-subtle p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm">
                      <p className="font-bold">{inv.teamName}</p>
                      <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                        Diundang oleh: {inv.invitedByName}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => flash(respondTeamInvitation(inv.id, true))}
                        className="btn-teal text-xs"
                      >
                        Terima Undangan
                      </button>
                      <button
                        type="button"
                        onClick={() => flash(respondTeamInvitation(inv.id, false))}
                        className="btn-secondary text-xs"
                      >
                        Tolak
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-3">
              <h2 className="text-xl font-bold">Tim Saya ({myTeams.length})</h2>
              {myTeams.map((team) => (
                <article key={team.id} className="surface-card p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold">{team.name}</h3>
                    <StatusTag
                      label={team.teamType === 'permanent' ? 'Permanent Team' : 'Flexible Project Team'}
                      tone={team.teamType === 'permanent' ? 'teal' : 'ochre'}
                    />
                  </div>
                  <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                    {team.description}
                  </p>
                  <div className="text-xs pt-2 border-t space-y-1" style={{ borderColor: 'var(--border-subtle)' }}>
                    <p className="font-semibold">Anggota ({team.members.length}):</p>
                    {team.members.map((m) => (
                      <p key={m.studentId} style={{ color: 'var(--ink-secondary)' }}>
                        - {m.displayName} ({m.teamRole}, bergabung {m.joinedAt})
                      </p>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreateTeam} className="lg:col-span-5 surface-card p-5 space-y-4">
            <h2 className="text-lg font-bold">Buat Tim Baru</h2>
            <div>
              <label htmlFor="team-name" className="block text-xs font-semibold mb-1">
                Nama Tim
              </label>
              <input
                id="team-name"
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Contoh: Tim Inovasi Jaringan XI TJKT"
                className="field-input text-sm"
                required
              />
            </div>
            <div>
              <label htmlFor="team-type" className="block text-xs font-semibold mb-1">
                Tipe Tim
              </label>
              <select
                id="team-type"
                value={teamType}
                onChange={(e) => setTeamType(e.target.value as TeamType)}
                className="field-input text-sm"
              >
                <option value="permanent">Permanent Team (jangka panjang lintas proyek)</option>
                <option value="flexible_project">Flexible Project Team (khusus 1 proyek)</option>
              </select>
            </div>
            <div>
              <label htmlFor="team-desc" className="block text-xs font-semibold mb-1">
                Fokus Tim
              </label>
              <textarea
                id="team-desc"
                rows={2}
                value={teamDesc}
                onChange={(e) => setTeamDesc(e.target.value)}
                className="field-input text-sm"
              />
            </div>
            <div>
              <label htmlFor="team-invite" className="block text-xs font-semibold mb-1">
                Undang Anggota (Opsional, harus diterima eksplisit)
              </label>
              <select
                id="team-invite"
                value={inviteStudentId}
                onChange={(e) => setInviteStudentId(e.target.value)}
                className="field-input text-sm"
              >
                <option value="">Tanpa undangan awal</option>
                {state.students
                  .filter((s) => s.id !== student.id)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.displayName} ({s.major})
                    </option>
                  ))}
              </select>
            </div>
            <button type="submit" className="btn-primary w-full text-sm">
              Simpan Tim
            </button>
          </form>
        </section>
      )}

      {/* TAB 4: PRIVASI & NOTIFIKASI */}
      {tab === 'privacy' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 surface-card p-6 space-y-4">
            <h2 className="text-lg font-bold">Pengaturan Privasi & Keselamatan Siswa</h2>
            <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
              Email, nomor telepon, dan kode identitas sekolah tidak pernah ditampilkan di halaman publik maupun dibagikan otomatis
              kepada mitra.
            </p>
            <label className="flex items-start gap-3 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={student.privacySettings.showMajorPublic}
                onChange={(e) =>
                  flash(updateStudentPrivacy(student.id, { showMajorPublic: e.target.checked }))
                }
                className="mt-1 h-4 w-4"
              />
              <span>Tampilkan jurusan/kelas pada profil publik karya saya.</span>
            </label>
            <label className="flex items-start gap-3 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={student.privacySettings.showBioPublic}
                onChange={(e) =>
                  flash(updateStudentPrivacy(student.id, { showBioPublic: e.target.checked }))
                }
                className="mt-1 h-4 w-4"
              />
              <span>Tampilkan ringkasan minat inovasi di halaman publik.</span>
            </label>
            <label className="flex items-start gap-3 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={student.privacySettings.requireGuardianConsentForExternal}
                onChange={(e) =>
                  flash(
                    updateStudentPrivacy(student.id, { requireGuardianConsentForExternal: e.target.checked })
                  )
                }
                className="mt-1 h-4 w-4"
              />
              <span>Wajibkan penanda supervisi sekolah/persetujuan wali pada setiap Consent Record kolaborasi eksternal.</span>
            </label>
          </div>

          <div className="lg:col-span-6 surface-card p-6 space-y-3">
            <h2 className="text-lg font-bold">Notifikasi Siswa ({myNotifs.length})</h2>
            {myNotifs.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
                Belum ada notifikasi.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {myNotifs.map((n) => (
                  <li key={n.id} className="surface-subtle p-3.5 text-sm space-y-1">
                    <p className="font-bold">{n.title}</p>
                    <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                      {n.body}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
