import React, { useState } from 'react';
import { useKaryaLab } from '../store/KaryaLabContext';
import { useAuth } from '../auth/AuthContext';
import { READINESS_DISCLAIMER, READINESS_LEVELS } from '../domain/readiness';

export const AboutPage: React.FC = () => {
  return (
    <div className="w-full">
      {/* Editorial Hero */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-12 sm:pb-16 space-y-10">
        <div className="max-w-3xl space-y-4">
          <span className="vlt-eyebrow">Tata Kelola &amp; Rubrik</span>
          <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-medium leading-[1.12] tracking-[-0.035em] text-balance">
            Tata Kelola, Rubrik Readiness, dan Perlindungan Siswa
          </h1>
          <p className="text-sm sm:text-base lg:text-lg leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            KaryaLab dirancang untuk SMK Telkom Purwokerto guna mendukung SDG 9 (Industry, Innovation, and
            Infrastructure): menghubungkan inovasi siswa lintas jurusan dengan kebutuhan nyata UMKM dan industri melalui
            proses yang aman, terukur, dan terdokumentasi.
          </p>
        </div>

        {/* Wide Editorial Mountain Landscape Frame */}
        <figure
          className="relative h-56 sm:h-72 rounded-2xl border overflow-hidden shadow-md"
          style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
        >
          <img
            src="/assets/about-workspace.jpg"
            alt="Lanskap pegunungan berkabut sebagai ilustrasi cakrawala inovasi terbuka"
            loading="eager"
            decoding="async"
            className="h-full w-full object-cover object-center"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(22, 21, 19, 0.08) 35%, rgba(22, 21, 19, 0.72) 100%)',
            }}
            aria-hidden="true"
          />
          <figcaption
            className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{ color: '#f5f3ee' }}
          >
            <span
              className="font-medium px-3 py-1 rounded-full backdrop-blur-md border"
              style={{ backgroundColor: 'rgba(22, 21, 19, 0.74)', borderColor: 'rgba(245, 243, 238, 0.16)' }}
            >
              Tata Kelola Terbuka · Rubrik RL1 sampai RL9 · KL-PD-001
            </span>
            <span className="text-[11px] opacity-85">Foto latar: Unsplash License</span>
          </figcaption>
        </figure>
      </section>

      {/* Soft Linen Stone: 6-Role Separation Table */}
      <section className="vlt-soft-band py-16 sm:py-20 border-y" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="space-y-2 max-w-2xl">
            <span className="vlt-eyebrow">Enam Peran &amp; Batas Akses</span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-medium">
              Pemisahan Peran dan Batas Kepercayaan
            </h2>
          </div>

          <div className="overflow-x-auto surface-card">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}>
                  <th className="p-4 font-display font-medium">Peran</th>
                  <th className="p-4 font-display font-medium">Wewenang Utama</th>
                  <th className="p-4 font-display font-medium">Batasan Akses &amp; Perlindungan</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                <tr>
                  <td className="p-4 font-medium">Pengunjung Publik</td>
                  <td className="p-4">Menjelajahi karya Published, kebutuhan Published, dan mitra Verified.</td>
                  <td className="p-4" style={{ color: 'var(--ink-secondary)' }}>Tidak dapat melihat karya Draft/Pending, kontak pribadi siswa, atau dokumen privat.</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium">Siswa (Individu / Tim)</td>
                  <td className="p-4">Mendaftar, mengelola tim permanen/fleksibel, mengajukan karya, dan menyetujui kolaborasi.</td>
                  <td className="p-4" style={{ color: 'var(--ink-secondary)' }}>Tidak dapat mempublikasikan karya sebelum validasi sekolah, final approval admin, dan moderasi karya.</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium">Mitra Industri / UMKM</td>
                  <td className="p-4">Mempublikasikan kebutuhan dan mengirim 4 jenis permintaan kolaborasi.</td>
                  <td className="p-4" style={{ color: 'var(--ink-secondary)' }}>Terkunci sebelum organisasi berstatus Verified. Dilarang meminta kontak pribadi siswa.</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium">School Verifier</td>
                  <td className="p-4">Memvalidasi identitas siswa aktif sesuai referensi sekolah.</td>
                  <td className="p-4" style={{ color: 'var(--ink-secondary)' }}>Tidak melakukan final approval akun KaryaLab dan tidak melihat dokumen kolaborasi privat siswa.</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium">Readiness Curator</td>
                  <td className="p-4">Menilai bukti karya lintas kategori dan menetapkan Verified RL1 sampai RL9.</td>
                  <td className="p-4" style={{ color: 'var(--ink-secondary)' }}>Penilaian wajib menyertakan alasan tertulis; tidak memaksakan repository kode pada karya non-software.</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium">Platform Admin</td>
                  <td className="p-4">Final approval siswa, verifikasi mitra, moderasi karya/kebutuhan, laporan, dan audit.</td>
                  <td className="p-4" style={{ color: 'var(--ink-secondary)' }}>Tidak dapat melompati School Verifier dan tidak mengubah Readiness Level tanpa proses kurator.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Warm Charcoal Band: RL1-RL9 Rubrik Showcase with Diagonal Corner Triangles */}
      <section className="vlt-dark-band py-16 sm:py-24">
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="space-y-3 max-w-3xl">
            <span className="vlt-eyebrow-dark">Rubrik KL-RL-0.9</span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-medium">
              Skala Internal Readiness Level (RL1 sampai RL9)
            </h2>
            <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--ink-dark-secondary)' }}>
              {READINESS_DISCLAIMER}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {READINESS_LEVELS.map((rl) => (
              <article key={rl.level} className="vlt-tri-card vlt-dark-card p-6 flex flex-col justify-between gap-4">
                <div className="vlt-corner-tri" aria-hidden="true">
                  <span className="font-display text-xs font-semibold">{rl.code}</span>
                </div>

                <div className="space-y-2 pr-10">
                  <span className="text-xs font-medium" style={{ color: 'var(--accent-on-dark)' }}>
                    Tingkat {rl.level}
                  </span>
                  <h3 className="text-lg font-medium leading-snug">{rl.shortTitle}</h3>
                  <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--ink-dark-secondary)' }}>
                    {rl.description}
                  </p>
                </div>

                <p
                  className="text-xs pt-3 border-t leading-relaxed"
                  style={{ borderColor: 'rgba(245, 243, 238, 0.1)', color: 'var(--ink-dark-faint)' }}
                >
                  <strong style={{ color: 'var(--ink-dark-primary)' }}>Contoh bukti:</strong> {rl.expectedEvidence}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Warm Paper: Governance & Photo Credits */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="surface-card p-6 sm:p-8 space-y-3 text-sm">
          <h2 className="text-xl font-medium">Keamanan Tata Kelola &amp; Privasi Data</h2>
          <p className="leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            Seluruh aturan domain, hak akses enam peran, perhitungan Matchmaker berbobot, dan pencatatan riwayat audit
            dijalankan langsung di sisi server dengan sesi akun terautentikasi, bukan penyimpanan lokal di peramban.
          </p>
          <p className="text-xs pt-3 border-t leading-relaxed" style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}>
            <strong style={{ color: 'var(--ink-primary)' }}>Kredit Foto Dokumentasi:</strong> Foto UMKM pangan, gula
            kelapa, batik tulis, pujasera, kolam budidaya, kopi, dan lanskap Gunung Slamet bersumber dari kontributor
            Wikimedia Commons (lisensi CC BY / CC BY-SA 3.0–4.0); foto perangkat jaringan, elektronika, dan lanskap latar
            bersumber dari Unsplash (Unsplash License).
          </p>
        </div>
      </section>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { registerStudent, registerPartner } = useAuth();
  const { navigate } = useKaryaLab();
  const [tab, setTab] = useState<'student' | 'partner'>('student');

  // Form Siswa
  const [sName, setSName] = useState('');
  const [sDisplayName, setSDisplayName] = useState('');
  const [sMajor, setSMajor] = useState('XI PPLG');
  const [sGrade, setSGrade] = useState('Kelas 11');
  const [sEmail, setSEmail] = useState('');
  const [sPassword, setSPassword] = useState('');
  const [sConfirm, setSConfirm] = useState('');
  const [sRefCode, setSRefCode] = useState('');
  const [sBio, setSBio] = useState('');
  const [sFeedback, setSFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [sBusy, setSBusy] = useState(false);

  // Form Mitra
  const [pName, setPName] = useState('');
  const [pOrgName, setPOrgName] = useState('');
  const [pSector, setPSector] = useState('Industri Pangan UMKM');
  const [pLocation, setPLocation] = useState('Purwokerto, Banyumas');
  const [pRepName, setPRepName] = useState('');
  const [pRepRole, setPRepRole] = useState('Pemilik / Pengelola');
  const [pEmail, setPEmail] = useState('');
  const [pPassword, setPPassword] = useState('');
  const [pConfirm, setPConfirm] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pEvidence, setPEvidence] = useState('');
  const [pFeedback, setPFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [pBusy, setPBusy] = useState(false);

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSBusy(true);
    setSFeedback(null);
    try {
      await registerStudent({
        name: sName,
        email: sEmail,
        password: sPassword,
        passwordConfirmation: sConfirm,
        displayName: sDisplayName,
        major: sMajor,
        grade: sGrade,
        schoolReferenceCode: sRefCode,
        bio: sBio || undefined,
      });
      navigate('workspace');
    } catch (error) {
      setSFeedback({ ok: false, message: error instanceof Error ? error.message : 'Registrasi gagal.' });
    } finally {
      setSBusy(false);
    }
  };

  const handlePartnerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPBusy(true);
    setPFeedback(null);
    try {
      await registerPartner({
        name: pName,
        email: pEmail,
        password: pPassword,
        passwordConfirmation: pConfirm,
        organizationName: pOrgName,
        sector: pSector,
        location: pLocation,
        representativeName: pRepName,
        representativeRole: pRepRole,
        description: pDesc || undefined,
        evidenceSummary: pEvidence || undefined,
      });
      navigate('workspace');
    } catch (error) {
      setPFeedback({ ok: false, message: error instanceof Error ? error.message : 'Registrasi gagal.' });
    } finally {
      setPBusy(false);
    }
  };

  return (
    <section className="vlt-soft-band py-12 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left 5 Cols: Veltro Consultation-Style Context & 3-Step Verification Path */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <span className="vlt-eyebrow">Registrasi Akun</span>
              <h1 className="text-3xl sm:text-5xl font-medium leading-[1.12] tracking-[-0.035em]">
                Bergabung ke KaryaLab
              </h1>
              <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Daftar sebagai siswa SMK Telkom Purwokerto atau organisasi mitra UMKM/industri. Akun baru mengikuti alur
                verifikasi email, validasi sekolah atau mitra, dan persetujuan Platform Admin.
              </p>
            </div>

            <div className="space-y-3.5">
              {[
                {
                  num: '01',
                  title: 'Buat Akun Siswa atau Mitra',
                  desc: 'Data pribadi seperti email dan kode referensi sekolah dijaga privat dan tidak tampil di halaman publik.',
                },
                {
                  num: '02',
                  title: 'Validasi Berjenjang',
                  desc: 'Siswa divalidasi oleh School Verifier, sedangkan organisasi UMKM diverifikasi proporsional oleh Partner Verifier.',
                },
                {
                  num: '03',
                  title: 'Akses Ruang Kerja & Kolaborasi',
                  desc: 'Publikasikan karya atau kebutuhan, pantau kurasi RL1-RL9, dan catat Consent Record secara sah.',
                },
              ].map((step) => (
                <div key={step.num} className="surface-card p-5 flex items-start gap-4">
                  <span
                    className="w-11 h-11 rounded-xl inline-flex items-center justify-center shrink-0 font-display text-sm font-medium"
                    style={{ backgroundColor: 'var(--brand-crimson-soft)', color: 'var(--brand-crimson)' }}
                  >
                    {step.num}
                  </span>
                  <div className="space-y-1">
                    <h2 className="text-base font-medium">{step.title}</h2>
                    <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right 7 Cols: Crisp Form Card */}
          <div className="lg:col-span-7 space-y-4">
            <div
              className="inline-flex flex-wrap gap-2 p-1.5 rounded-full border"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              role="tablist"
              aria-label="Pilih jenis pendaftaran"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'student'}
                onClick={() => setTab('student')}
                className={tab === 'student' ? 'btn-primary text-sm !min-h-[38px]' : 'px-4 py-2 text-sm font-medium rounded-full cursor-pointer'}
                style={tab === 'student' ? undefined : { color: 'var(--ink-secondary)' }}
              >
                Daftar sebagai Siswa
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'partner'}
                onClick={() => setTab('partner')}
                className={tab === 'partner' ? 'btn-primary text-sm !min-h-[38px]' : 'px-4 py-2 text-sm font-medium rounded-full cursor-pointer'}
                style={tab === 'partner' ? undefined : { color: 'var(--ink-secondary)' }}
              >
                Daftar sebagai Mitra UMKM / Industri
              </button>
            </div>

            {tab === 'student' ? (
              <form onSubmit={handleStudentSubmit} className="surface-card p-6 sm:p-8 space-y-5">
                <div>
                  <h2 className="text-xl sm:text-2xl font-medium">Registrasi Mandiri Siswa</h2>
                  <p className="text-xs mt-1" style={{ color: 'var(--ink-secondary)' }}>
                    Alur verifikasi: Verifikasi Email -&gt; Validasi School Verifier -&gt; Persetujuan Akhir Platform Admin.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-s-fullname" className="block text-xs font-semibold mb-1.5">
                      Nama Lengkap
                    </label>
                    <input
                      id="reg-s-fullname"
                      type="text"
                      value={sName}
                      onChange={(e) => setSName(e.target.value)}
                      placeholder="Nama Lengkap Anda"
                      className="field-input"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-s-name" className="block text-xs font-semibold mb-1.5">
                      Nama Tampilan Publik
                    </label>
                    <input
                      id="reg-s-name"
                      type="text"
                      value={sDisplayName}
                      onChange={(e) => setSDisplayName(e.target.value)}
                      placeholder="Nama yang tampil di halaman publik"
                      className="field-input"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-s-email" className="block text-xs font-semibold mb-1.5">
                      Email (Disimpan Privat)
                    </label>
                    <input
                      id="reg-s-email"
                      type="email"
                      autoComplete="email"
                      value={sEmail}
                      onChange={(e) => setSEmail(e.target.value)}
                      placeholder="nama@example.sch.id"
                      className="field-input"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-s-major" className="block text-xs font-semibold mb-1.5">
                      Jurusan / Kelas
                    </label>
                    <select id="reg-s-major" value={sMajor} onChange={(e) => setSMajor(e.target.value)} className="field-input">
                      <option value="X PPLG">X PPLG</option>
                      <option value="XI PPLG">XI PPLG</option>
                      <option value="X TJKT">X TJKT</option>
                      <option value="XI TJKT">XI TJKT</option>
                      <option value="XI TJA">XI TJA</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="reg-s-grade" className="block text-xs font-semibold mb-1.5">
                      Tingkat
                    </label>
                    <select id="reg-s-grade" value={sGrade} onChange={(e) => setSGrade(e.target.value)} className="field-input">
                      <option value="Kelas 10">Kelas 10</option>
                      <option value="Kelas 11">Kelas 11</option>
                      <option value="Kelas 12">Kelas 12</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="reg-s-password" className="block text-xs font-semibold mb-1.5">
                      Password
                    </label>
                    <input
                      id="reg-s-password"
                      type="password"
                      autoComplete="new-password"
                      value={sPassword}
                      onChange={(e) => setSPassword(e.target.value)}
                      placeholder="Min. 8 karakter, huruf besar/kecil dan angka"
                      className="field-input"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="reg-s-confirm" className="block text-xs font-semibold mb-1.5">
                      Konfirmasi Password
                    </label>
                    <input
                      id="reg-s-confirm"
                      type="password"
                      autoComplete="new-password"
                      value={sConfirm}
                      onChange={(e) => setSConfirm(e.target.value)}
                      className="field-input"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-s-ref" className="block text-xs font-semibold mb-1.5">
                    Kode Pembanding Sekolah (Hanya Dilihat School Verifier, Tidak Publik)
                  </label>
                  <input
                    id="reg-s-ref"
                    type="text"
                    value={sRefCode}
                    onChange={(e) => setSRefCode(e.target.value)}
                    placeholder="Contoh kode simulasi: REF-DEMO-1120"
                    className="field-input"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="reg-s-bio" className="block text-xs font-semibold mb-1.5">
                    Minat Inovasi Singkat (Opsional)
                  </label>
                  <textarea
                    id="reg-s-bio"
                    rows={2}
                    value={sBio}
                    onChange={(e) => setSBio(e.target.value)}
                    placeholder="Tuliskan bidang inovasi atau proyek yang ingin Anda kembangkan..."
                    className="field-input"
                  />
                </div>

                {sFeedback && (
                  <div
                    role="status"
                    className="rounded-xl border p-3.5 text-sm font-medium"
                    style={{
                      backgroundColor: sFeedback.ok ? 'var(--brand-teal-soft)' : 'var(--brand-crimson-soft)',
                      borderColor: sFeedback.ok ? 'var(--brand-teal)' : 'var(--brand-crimson)',
                    }}
                  >
                    {sFeedback.message}
                  </div>
                )}

                <button type="submit" className="btn-primary w-full sm:w-auto" disabled={sBusy}>
                  {sBusy ? 'Memproses...' : 'Daftarkan Akun Siswa (Masuk Tahap Verifikasi)'}
                </button>
              </form>
            ) : (
              <form onSubmit={handlePartnerSubmit} className="surface-card p-6 sm:p-8 space-y-5">
                <div>
                  <h2 className="text-xl sm:text-2xl font-medium">Registrasi Organisasi Mitra UMKM / Industri</h2>
                  <p className="text-xs mt-1" style={{ color: 'var(--ink-secondary)' }}>
                    Bukti verifikasi dirancang proporsional bagi UMKM kecil. Publikasi kebutuhan dan kolaborasi terbuka
                    setelah organisasi berstatus Verified.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-p-name" className="block text-xs font-semibold mb-1.5">
                      Nama Lengkap Perwakilan (Akun)
                    </label>
                    <input
                      id="reg-p-name"
                      type="text"
                      value={pName}
                      onChange={(e) => setPName(e.target.value)}
                      placeholder="Nama lengkap Anda"
                      className="field-input"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-p-org" className="block text-xs font-semibold mb-1.5">
                      Nama Organisasi / UMKM
                    </label>
                    <input
                      id="reg-p-org"
                      type="text"
                      value={pOrgName}
                      onChange={(e) => setPOrgName(e.target.value)}
                      placeholder="Nama Usaha atau Instansi"
                      className="field-input"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-p-sector" className="block text-xs font-semibold mb-1.5">
                      Sektor Usaha
                    </label>
                    <input
                      id="reg-p-sector"
                      type="text"
                      value={pSector}
                      onChange={(e) => setPSector(e.target.value)}
                      className="field-input"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-p-loc" className="block text-xs font-semibold mb-1.5">
                      Lokasi
                    </label>
                    <input
                      id="reg-p-loc"
                      type="text"
                      value={pLocation}
                      onChange={(e) => setPLocation(e.target.value)}
                      className="field-input"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-p-email" className="block text-xs font-semibold mb-1.5">
                      Email Resmi Perwakilan
                    </label>
                    <input
                      id="reg-p-email"
                      type="email"
                      autoComplete="email"
                      value={pEmail}
                      onChange={(e) => setPEmail(e.target.value)}
                      placeholder="perwakilan@example.org"
                      className="field-input"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-p-rep" className="block text-xs font-semibold mb-1.5">
                      Nama Perwakilan
                    </label>
                    <input
                      id="reg-p-rep"
                      type="text"
                      value={pRepName}
                      onChange={(e) => setPRepName(e.target.value)}
                      placeholder="Nama Perwakilan Organisasi"
                      className="field-input"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-p-role" className="block text-xs font-semibold mb-1.5">
                      Jabatan Perwakilan
                    </label>
                    <input
                      id="reg-p-role"
                      type="text"
                      value={pRepRole}
                      onChange={(e) => setPRepRole(e.target.value)}
                      className="field-input"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-p-password" className="block text-xs font-semibold mb-1.5">
                      Password
                    </label>
                    <input
                      id="reg-p-password"
                      type="password"
                      autoComplete="new-password"
                      value={pPassword}
                      onChange={(e) => setPPassword(e.target.value)}
                      placeholder="Min. 8 karakter, huruf besar/kecil dan angka"
                      className="field-input"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="reg-p-confirm" className="block text-xs font-semibold mb-1.5">
                      Konfirmasi Password
                    </label>
                    <input
                      id="reg-p-confirm"
                      type="password"
                      autoComplete="new-password"
                      value={pConfirm}
                      onChange={(e) => setPConfirm(e.target.value)}
                      className="field-input"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-p-desc" className="block text-xs font-semibold mb-1.5">
                    Deskripsi Singkat Kegiatan Usaha
                  </label>
                  <textarea
                    id="reg-p-desc"
                    rows={2}
                    value={pDesc}
                    onChange={(e) => setPDesc(e.target.value)}
                    placeholder="Jelaskan bidang usaha dan kebutuhan kolaborasi secara ringkas..."
                    className="field-input"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="reg-p-evidence" className="block text-xs font-semibold mb-1.5">
                    Ringkasan Bukti Verifikasi Proporsional (NIB / Surat Usaha / Profil Lokasi)
                  </label>
                  <input
                    id="reg-p-evidence"
                    type="text"
                    value={pEvidence}
                    onChange={(e) => setPEvidence(e.target.value)}
                    placeholder="Contoh: Surat keterangan usaha mikro kelurahan & alamat operasional"
                    className="field-input"
                  />
                </div>

                {pFeedback && (
                  <div
                    role="status"
                    className="rounded-xl border p-3.5 text-sm font-medium"
                    style={{
                      backgroundColor: pFeedback.ok ? 'var(--brand-teal-soft)' : 'var(--brand-crimson-soft)',
                      borderColor: pFeedback.ok ? 'var(--brand-teal)' : 'var(--brand-crimson)',
                    }}
                  >
                    {pFeedback.message}
                  </div>
                )}

                <button type="submit" className="btn-teal w-full sm:w-auto" disabled={pBusy}>
                  {pBusy ? 'Memproses...' : 'Ajukan Verifikasi Organisasi Mitra'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
