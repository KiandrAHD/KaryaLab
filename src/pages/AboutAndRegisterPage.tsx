import React, { useState } from 'react';
import { useKaryaLab } from '../store/KaryaLabContext';
import { READINESS_DISCLAIMER, READINESS_LEVELS } from '../domain/readiness';
import { StatusTag } from '../components/ReadinessMeter';

export const AboutPage: React.FC = () => {
  return (
    <div className="space-y-10 pb-16 pt-6">
      <div className="border-b pb-5 max-w-3xl" style={{ borderColor: 'var(--border-subtle)' }}>
        <h1 className="font-serif-display text-3xl sm:text-4xl">Tata Kelola, Rubrik Readiness, dan Perlindungan Siswa</h1>
        <p className="text-sm sm:text-base mt-2 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
          KaryaLab dirancang untuk SMK Telkom Purwokerto guna mendukung SDG 9 (Industry, Innovation, and Infrastructure):
          menghubungkan inovasi siswa lintas jurusan dengan kebutuhan nyata UMKM dan industri melalui proses yang aman,
          terukur, dan terdokumentasi.
        </p>
      </div>

      {/* Batas Kepercayaan per Peran */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Pemisahan Peran dan Batas Kepercayaan</h2>
        <div className="overflow-x-auto surface-card">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-subtle)' }}>
                <th className="p-3.5 font-bold">Peran</th>
                <th className="p-3.5 font-bold">Wewenang Utama</th>
                <th className="p-3.5 font-bold">Batasan Akses & Perlindungan</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              <tr>
                <td className="p-3.5 font-semibold">Pengunjung Publik</td>
                <td className="p-3.5">Menjelajahi karya Published, kebutuhan Published, dan mitra Verified.</td>
                <td className="p-3.5" style={{ color: 'var(--ink-secondary)' }}>Tidak dapat melihat karya Draft/Pending, kontak pribadi siswa, atau dokumen privat.</td>
              </tr>
              <tr>
                <td className="p-3.5 font-semibold">Siswa (Individu / Tim)</td>
                <td className="p-3.5">Mendaftar, mengelola tim permanen/fleksibel, mengajukan karya, dan menyetujui kolaborasi.</td>
                <td className="p-3.5" style={{ color: 'var(--ink-secondary)' }}>Tidak dapat mempublikasikan karya sebelum validasi sekolah, final approval admin, dan moderasi karya.</td>
              </tr>
              <tr>
                <td className="p-3.5 font-semibold">Mitra Industri / UMKM</td>
                <td className="p-3.5">Mempublikasikan kebutuhan dan mengirim 4 jenis permintaan kolaborasi.</td>
                <td className="p-3.5" style={{ color: 'var(--ink-secondary)' }}>Terkunci sebelum organisasi berstatus Verified. Dilarang meminta kontak pribadi siswa.</td>
              </tr>
              <tr>
                <td className="p-3.5 font-semibold">School Verifier</td>
                <td className="p-3.5">Memvalidasi identitas siswa aktif sesuai referensi sekolah.</td>
                <td className="p-3.5" style={{ color: 'var(--ink-secondary)' }}>Tidak melakukan final approval akun KaryaLab dan tidak melihat dokumen kolaborasi privat siswa.</td>
              </tr>
              <tr>
                <td className="p-3.5 font-semibold">Readiness Curator</td>
                <td className="p-3.5">Menilai bukti karya lintas kategori dan menetapkan Verified RL1 sampai RL9.</td>
                <td className="p-3.5" style={{ color: 'var(--ink-secondary)' }}>Penilaian wajib menyertakan alasan tertulis; tidak memaksakan repository kode pada karya non-software.</td>
              </tr>
              <tr>
                <td className="p-3.5 font-semibold">Platform Admin</td>
                <td className="p-3.5">Final approval siswa, verifikasi mitra, moderasi karya/kebutuhan, laporan, dan audit.</td>
                <td className="p-3.5" style={{ color: 'var(--ink-secondary)' }}>Tidak dapat melompati School Verifier dan tidak mengubah Readiness Level tanpa proses kurator.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Tabel Skala Readiness Level 1-9 */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold">Skala Internal Readiness Level (RL1 sampai RL9)</h2>
          <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
            {READINESS_DISCLAIMER}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {READINESS_LEVELS.map((rl) => (
            <div key={rl.level} className="surface-card p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono-code font-bold text-base" style={{ color: 'var(--brand-teal)' }}>
                  {rl.code}
                </span>
                <StatusTag label={`Tingkat ${rl.level}`} tone="neutral" />
              </div>
              <h3 className="text-sm font-bold">{rl.shortTitle}</h3>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                {rl.description}
              </p>
              <p className="text-xs pt-1 border-t" style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-secondary)' }}>
                <strong style={{ color: 'var(--ink-primary)' }}>Contoh bukti:</strong> {rl.expectedEvidence}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Catatan Arsitektur & Prototipe */}
      <section className="surface-subtle p-6 space-y-2 text-sm">
        <h2 className="text-lg font-bold">Catatan Prototipe Demo Lokal & Rencana Produksi</h2>
        <p style={{ color: 'var(--ink-secondary)' }}>
          Dokumen perencanaan KaryaLab (`KL-PD-001`) merancang implementasi produksi dengan Laravel PHP dan MySQL sebagai
          modular monolith. Untuk keperluan demonstrasi lokal Lomba Vibe Coding tanpa ketergantungan server database eksternal,
          aplikasi ini menjalankan seluruh aturan domain, guard otorisasi, matchmaker berbobot, dan audit trail langsung di
          browser dengan penyimpanan lokal (`localStorage`).
        </p>
      </section>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { registerStudent, registerPartner, setRole, navigate } = useKaryaLab();
  const [tab, setTab] = useState<'student' | 'partner'>('student');

  // Form Siswa
  const [sName, setSName] = useState('');
  const [sMajor, setSMajor] = useState('XI PPLG');
  const [sGrade, setSGrade] = useState('Kelas 11');
  const [sEmail, setSEmail] = useState('');
  const [sRefCode, setSRefCode] = useState('');
  const [sBio, setSBio] = useState('');
  const [sFeedback, setSFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Form Mitra
  const [pName, setPName] = useState('');
  const [pSector, setPSector] = useState('Industri Pangan UMKM');
  const [pLocation, setPLocation] = useState('Purwokerto, Banyumas');
  const [pRepName, setPRepName] = useState('');
  const [pRepRole, setPRepRole] = useState('Pemilik / Pengelola');
  const [pEmail, setPEmail] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pEvidence, setPEvidence] = useState('');
  const [pFeedback, setPFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = registerStudent({
      displayName: sName,
      major: sMajor,
      grade: sGrade,
      privateEmail: sEmail,
      schoolReferenceCode: sRefCode,
      bio: sBio,
    });
    setSFeedback(res);
  };

  const handlePartnerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = registerPartner({
      name: pName,
      sector: pSector,
      location: pLocation,
      representativeName: pRepName,
      representativeRole: pRepRole,
      privateEmail: pEmail,
      description: pDesc,
      evidenceSummary: pEvidence,
    });
    setPFeedback(res);
  };

  return (
    <div className="space-y-8 pb-16 pt-6 max-w-4xl mx-auto">
      <div className="space-y-2 border-b pb-5" style={{ borderColor: 'var(--border-subtle)' }}>
        <h1 className="font-serif-display text-3xl sm:text-4xl">Bergabung ke KaryaLab</h1>
        <p className="text-sm sm:text-base" style={{ color: 'var(--ink-secondary)' }}>
          Daftar sebagai siswa SMK Telkom Purwokerto atau organisasi mitra UMKM/industri, atau langsung uji ruang kerja
          masing-masing peran melalui akun simulasi demo di bawah.
        </p>
      </div>

      {/* Akses Cepat Demo Multi-Peran */}
      <section className="surface-subtle p-5 space-y-3">
        <h2 className="text-sm font-bold">Masuk Cepat ke Akun Simulasi Demo (Untuk Presentasi & Uji Alur)</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setRole('student');
              navigate('workspace');
            }}
            className="btn-secondary text-sm"
          >
            Dashboard Siswa
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('partner');
              navigate('workspace');
            }}
            className="btn-secondary text-sm"
          >
            Dashboard Mitra
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('school_verifier');
              navigate('workspace');
            }}
            className="btn-secondary text-sm"
          >
            Antrean School Verifier
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('curator');
              navigate('workspace');
            }}
            className="btn-secondary text-sm"
          >
            Antrean Readiness Curator
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('admin');
              navigate('workspace');
            }}
            className="btn-secondary text-sm"
          >
            Panel Platform Admin
          </button>
        </div>
      </section>

      {/* Tabs Pendaftaran Mandiri */}
      <div className="flex gap-2" role="tablist" aria-label="Pilih jenis pendaftaran">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'student'}
          onClick={() => setTab('student')}
          className={tab === 'student' ? 'btn-primary text-sm' : 'btn-secondary text-sm'}
        >
          Daftar sebagai Siswa
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'partner'}
          onClick={() => setTab('partner')}
          className={tab === 'partner' ? 'btn-teal text-sm' : 'btn-secondary text-sm'}
        >
          Daftar sebagai Mitra UMKM / Industri
        </button>
      </div>

      {tab === 'student' ? (
        <form onSubmit={handleStudentSubmit} className="surface-card p-6 space-y-4">
          <div>
            <h2 className="text-xl font-bold">Registrasi Mandiri Siswa</h2>
            <p className="text-xs mt-1" style={{ color: 'var(--ink-secondary)' }}>
              Alur verifikasi: Verifikasi Email -&gt; Validasi School Verifier -&gt; Persetujuan Akhir Platform Admin. Gunakan data
              contoh/simulasi untuk demo lokal.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-s-name" className="block text-sm font-semibold mb-1">
                Nama Tampilan Publik
              </label>
              <input
                id="reg-s-name"
                type="text"
                value={sName}
                onChange={(e) => setSName(e.target.value)}
                placeholder="Nama Lengkap Anda"
                className="field-input"
                required
              />
            </div>
            <div>
              <label htmlFor="reg-s-email" className="block text-sm font-semibold mb-1">
                Email (Disimpan Privat)
              </label>
              <input
                id="reg-s-email"
                type="email"
                value={sEmail}
                onChange={(e) => setSEmail(e.target.value)}
                placeholder="nama@example.sch.id"
                className="field-input"
                required
              />
            </div>
            <div>
              <label htmlFor="reg-s-major" className="block text-sm font-semibold mb-1">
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
              <label htmlFor="reg-s-grade" className="block text-sm font-semibold mb-1">
                Tingkat
              </label>
              <select id="reg-s-grade" value={sGrade} onChange={(e) => setSGrade(e.target.value)} className="field-input">
                <option value="Kelas 10">Kelas 10</option>
                <option value="Kelas 11">Kelas 11</option>
                <option value="Kelas 12">Kelas 12</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="reg-s-ref" className="block text-sm font-semibold mb-1">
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
            <label htmlFor="reg-s-bio" className="block text-sm font-semibold mb-1">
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
              className="rounded border p-3 text-sm font-medium"
              style={{
                backgroundColor: sFeedback.ok ? 'var(--brand-teal-soft)' : 'var(--brand-crimson-soft)',
                borderColor: sFeedback.ok ? 'var(--brand-teal)' : 'var(--brand-crimson)',
              }}
            >
              {sFeedback.message}
            </div>
          )}

          <button type="submit" className="btn-primary">
            Daftarkan Akun Siswa (Masuk Tahap Verifikasi)
          </button>
        </form>
      ) : (
        <form onSubmit={handlePartnerSubmit} className="surface-card p-6 space-y-4">
          <div>
            <h2 className="text-xl font-bold">Registrasi Organisasi Mitra UMKM / Industri</h2>
            <p className="text-xs mt-1" style={{ color: 'var(--ink-secondary)' }}>
              Bukti verifikasi dirancang proporsional bagi UMKM kecil. Publikasi kebutuhan dan kolaborasi terbuka setelah
              organisasi berstatus Verified.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-p-name" className="block text-sm font-semibold mb-1">
                Nama Organisasi / UMKM
              </label>
              <input
                id="reg-p-name"
                type="text"
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="Nama Usaha atau Instansi"
                className="field-input"
                required
              />
            </div>
            <div>
              <label htmlFor="reg-p-sector" className="block text-sm font-semibold mb-1">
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
              <label htmlFor="reg-p-loc" className="block text-sm font-semibold mb-1">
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
              <label htmlFor="reg-p-email" className="block text-sm font-semibold mb-1">
                Email Resmi Perwakilan
              </label>
              <input
                id="reg-p-email"
                type="email"
                value={pEmail}
                onChange={(e) => setPEmail(e.target.value)}
                placeholder="perwakilan@example.org"
                className="field-input"
                required
              />
            </div>
            <div>
              <label htmlFor="reg-p-rep" className="block text-sm font-semibold mb-1">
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
              <label htmlFor="reg-p-role" className="block text-sm font-semibold mb-1">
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
          </div>

          <div>
            <label htmlFor="reg-p-desc" className="block text-sm font-semibold mb-1">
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
            <label htmlFor="reg-p-evidence" className="block text-sm font-semibold mb-1">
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
              className="rounded border p-3 text-sm font-medium"
              style={{
                backgroundColor: pFeedback.ok ? 'var(--brand-teal-soft)' : 'var(--brand-crimson-soft)',
                borderColor: pFeedback.ok ? 'var(--brand-teal)' : 'var(--brand-crimson)',
              }}
            >
              {pFeedback.message}
            </div>
          )}

          <button type="submit" className="btn-teal">
            Ajukan Verifikasi Organisasi Mitra
          </button>
        </form>
      )}
    </div>
  );
};
